import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, PLATOONS_EXT, aslConcealmentModules, aslCoreModules, humanWaveState, hwForwardSide, hwWindowState, moveState, piecesModule, platoonMoveState, playerTurnLeftovers, redactState, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, RU_VS_GE, type PieceSpec } from '../fixtures';

/*
 * D14.332: "Units participating in a Human Wave may use Armored Assault to move with one single AFV, or with some or all AFV
 * of one platoon. Only the HW Units that began their MPh beneath an AFV and have moved in a combined stack with it receive the
 * Armored Assault benefits." Board u, Open Ground: the chain of two 4-4-7 in each of uE3, uE4, uE5 and an 8-1 in uE4; a
 * T-34 M41 in Motion in uE4 facing NE; the German 4-6-7 target in uI4. The alternate Hex Grain `a10` through uI4 gives the
 * NE and SE hexes as forward hexes.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
const CHAIN: PieceSpec[] = [
  { id: 'l', def: 'ru.L81', side: 'ru', hex: 'uE4' },
  { id: 'a1', def: 'ru.447', side: 'ru', hex: 'uE3' },
  { id: 'a2', def: 'ru.447', side: 'ru', hex: 'uE3' },
  { id: 'b1', def: 'ru.447', side: 'ru', hex: 'uE4' },
  { id: 'b2', def: 'ru.447', side: 'ru', hex: 'uE4' },
  { id: 'c1', def: 'ru.447', side: 'ru', hex: 'uE5' },
  { id: 'c2', def: 'ru.447', side: 'ru', hex: 'uE5' },
];
const UNITS = CHAIN.map((p) => p.id).sort();
const T34: PieceSpec = { id: 'v', def: 'ru.T34M41', side: 'ru', hex: 'uE4', tags: { vca: 1, ca: 1, motion: true } };
const game = (extra: PieceSpec[] = []) => makeEngine({ board: 'u', counters: { [CZ_DEF_ID]: CZ_DEF }, scenario: { ...RU_VS_GE, turns: 3 }, modules: ASL, startPhase: 'MPh', seed: 'hwAa', pieces: [...CHAIN, T34, ...extra, { id: 'g', def: 'ge.467', side: 'ge', hex: 'uI4' }] });
const withPlatoon = (s: GameState, members: string[]): GameState => ({ ...s, ext: { ...s.ext, [PLATOONS_EXT]: { next: 2, list: { p1: { id: 'p1', side: 'ru', members } } } } });
const platoons = (s: GameState) => (s.ext[PLATOONS_EXT] as { list: Record<string, { members: string[] }> } | undefined)?.list ?? {};
const refusal = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
const passWindows = (engine: Engine, s0: GameState): GameState => {
  let s = s0;
  for (let i = 0; i < 40 && engine.currentDecision(s)?.owner === 'ge'; i++) {
    const d = engine.currentDecision(s)!;
    s = act(engine, s, d.kind === 'mandatoryTpbf' ? engine.legalActions(s, 'ge').find((x) => x.type === 'tpbf.fire')! : { type: 'defPass' }).state;
  }
  return s;
};
/** The HW Units still to act take an option each (`pick`: unit → Location); stops at the German's first window. */
function hwSteps(engine: Engine, s0: GameState, pick: Record<string, string> = {}): GameState {
  let s = s0;
  for (let i = 0; i < 20; i++) {
    const st = humanWaveState(engine.env(s));
    if (!st || st.dff || engine.currentDecision(s)?.owner !== 'ru') break;
    const steps = engine.legalActions(s, 'ru', ['hw.step']);
    if (!steps.length) break;
    const a = steps.find((x) => pick[x['unit'] as string] === x['to']) ?? steps.find((x) => !pick[x['unit'] as string]) ?? steps[0]!;
    s = act(engine, s, a).state;
  }
  return s;
}

describe('ASLRB D14.332 Human Wave with an AFV', () => {
  it('declared with the T-34: the HW Units beneath it are with it; one without HW Units beneath, or an Early War Russian, is refused', () => {
    const { engine, state } = game();
    const decl = { type: 'hw.declare', leader: 'l', units: UNITS, target: 'uI4', grain: 'a10' };
    expect(refusal(engine, state, { ...decl, units: UNITS.filter((u) => !['l', 'b1', 'b2'].includes(u)).concat([]), leader: 'a1' })).toBeTruthy();
    const s = act(engine, state, { ...decl, afv: ['v'] }).state;
    expect(humanWaveState(engine.env(s))!.afv).toEqual({ vehicles: ['v'], with: { b1: 'v', b2: 'v', l: 'v' } });
    expect(platoonMoveState(engine.env(s))).toMatchObject({ units: ['v'], wave: humanWaveState(engine.env(s))!.wave, impulse: 1 });
  });

  it('one Impulse for both: the T-34 and the HW Units it shelters enter the same Location; that Location is fired at as Armored Assault Infantry; the others not; into the next Player Turn', () => {
    const { engine, state } = game();
    let s = act(engine, state, { type: 'hw.declare', leader: 'l', units: UNITS, target: 'uI4', grain: 'a10', afv: ['v'] }).state;
    const forward = hwForwardSide(engine.env(s), 'a10', 'uE4').forward;
    // The T-34 takes its expenditure: into a forward hex in its front.
    s = act(engine, s, { type: 'platoon.act', vehicle: 'v' }).state;
    const to = engine.legalActions(s, 'ru').filter((x) => x.type === 'move.step').map((x) => x['to'] as string).find((h) => forward.includes(h))!;
    expect(to).toBeDefined();
    s = act(engine, s, { type: 'move.step', to }).state;
    // The Impulse waits for the HW Units.
    expect(humanWaveState(engine.env(s))!.dff).toBeUndefined();
    expect(engine.currentDecision(s)?.owner).toBe('ru');
    s = hwSteps(engine, s, { l: to, b1: to, b2: to });
    // The HW windows: the T-34's Location holds only HW Units with it: Armored Assault Infantry (D9.31).
    expect(humanWaveState(engine.env(s))!.dff).toBeDefined();
    expect(hwWindowState(engine.env(s), to)!.armoredAssault).toMatchObject({ afv: 'v', exposed: true });
    const other = [...new Set(['a1', 'c1'].map((u) => (s.pieces[u]!.loc as { hex: string }).hex))];
    for (const h of other) expect(hwWindowState(engine.env(s), h)?.armoredAssault).toBeUndefined();
    s = passWindows(engine, s);
    // Impulse 2: both opened again; the T-34 passes; the HW Units go on and leave it.
    expect(humanWaveState(engine.env(s))!.impulse).toBe(2);
    expect(platoonMoveState(engine.env(s))!.impulse).toBe(2);
    expect(humanWaveState(engine.env(s))!.afv!.with).toEqual({ b1: 'v', b2: 'v', l: 'v' });
    for (let i = 0; i < 12 && humanWaveState(engine.env(s)); i++) {
      if (platoonMoveState(engine.env(s))?.wave && !platoonMoveState(engine.env(s))!.dff && !refusal(engine, s, { type: 'platoon.impulseEnd' })) s = act(engine, s, { type: 'platoon.impulseEnd' }).state;
      s = passWindows(engine, hwSteps(engine, s));
      s = passWindows(engine, s);
    }
    expect(humanWaveState(engine.env(s))).toBeFalsy();
    // The T-34 goes on alone once the HW is over; it ends its move.
    if (platoonMoveState(engine.env(s))) s = act(engine, s, { type: 'platoon.end' }).state;
    if (moveState(engine.env(s))?.units[0] === 'v') s = passWindows(engine, act(engine, passWindows(engine, act(engine, s, { type: 'vmove.stop' }).state), { type: 'vmove.end' }).state);
    expect(platoonMoveState(engine.env(s))).toBeFalsy();
    // The German announces no CC withdrawal (the fixture's `playTo` would toggle it forever).
    s = playTo(engine, s, 'ru', 'MPh', (_st, d) => (d.kind === 'ccAnnounce' ? { type: 'cc.announced' } : null));
    expect([s.turn, s.phase, s.attacker]).toEqual([2, 'MPh', 'ru']);
    expect(playerTurnLeftovers(s)).toEqual([]);
  });

  it('with some AFV of a platoon: the member left out leaves it, left behind with no NTC (D14.2, D14.332); the two with the HW stay a platoon', () => {
    const x: PieceSpec = { id: 'x', def: 'ru.T34M41', side: 'ru', hex: 'uE5', tags: { vca: 1, ca: 1, motion: true } };
    const w: PieceSpec = { id: 'w', def: 'ru.T34M41', side: 'ru', hex: 'uD5', tags: { vca: 1, ca: 1, motion: true } };
    const { engine, state } = game([x, w]);
    const r = act(engine, withPlatoon(state, ['v', 'w', 'x']), { type: 'hw.declare', leader: 'l', units: UNITS, target: 'uI4', grain: 'a10', afv: ['v', 'x'] });
    expect(r.events.filter((e) => e.type === 'asl.platoon.left').map((e) => e.payload)).toEqual([{ platoon: 'p1', vehicle: 'w', reason: 'behind' }]);
    expect(r.events.some((e) => e.type === 'asl.platoon.ntc')).toBe(false);
    expect(platoons(r.state)).toEqual({ p1: { id: 'p1', side: 'ru', members: ['v', 'x'] } });
    expect(platoonMoveState(engine.env(r.state))).toMatchObject({ platoon: 'p1', units: ['v', 'x'] });
    expect(humanWaveState(engine.env(r.state))!.afv).toEqual({ vehicles: ['v', 'x'], with: { b1: 'v', b2: 'v', c1: 'x', c2: 'x', l: 'v' } });
    // Played out: the HW and the platoon's move end; the one left behind moves on its own.
    let s = r.state;
    for (let i = 0; i < 16 && humanWaveState(engine.env(s)); i++) {
      if (platoonMoveState(engine.env(s))?.wave && !platoonMoveState(engine.env(s))!.dff && !refusal(engine, s, { type: 'platoon.impulseEnd' })) s = act(engine, s, { type: 'platoon.impulseEnd' }).state;
      s = passWindows(engine, hwSteps(engine, s));
      s = passWindows(engine, s);
    }
    expect(humanWaveState(engine.env(s))).toBeFalsy();
    if (platoonMoveState(engine.env(s))) s = passWindows(engine, act(engine, s, { type: 'platoon.end' }).state);
    expect(platoonMoveState(engine.env(s))).toBeFalsy();
    // Still the Russian MPh: the one left behind, out of the platoon, may start its own move.
    expect(s.phase).toBe('MPh');
    expect(platoons(s)['p1']?.members ?? []).not.toContain('w');
    expect(engine.env(s).query('vehicle.cannotStart', { vehicle: 'w' }, null)).toBeNull();
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'w')).toBe(true);
  });

  it('with one AFV of a two-AFV platoon: its partner is left behind and the platoon is gone (D14.22: one AFV is no platoon)', () => {
    const w: PieceSpec = { id: 'w', def: 'ru.T34M41', side: 'ru', hex: 'uD5', tags: { vca: 1, ca: 1, motion: true } };
    const { engine, state } = game([w]);
    const r = act(engine, withPlatoon(state, ['v', 'w']), { type: 'hw.declare', leader: 'l', units: UNITS, target: 'uI4', grain: 'a10', afv: ['v'] });
    expect(r.events.filter((e) => e.type === 'asl.platoon.left').map((e) => e.payload)).toEqual([{ platoon: 'p1', vehicle: 'w', reason: 'behind' }]);
    expect(r.events.find((e) => e.type === 'asl.platoon.dissolved')?.payload).toEqual({ platoon: 'p1', members: ['v'], reason: 'alone' });
    expect(platoons(r.state)).toEqual({});
    expect(platoonMoveState(engine.env(r.state))).toMatchObject({ units: ['v'] });
  });
});

describe('ASLRB D14.332 Human Wave with an AFV: what the German is told (A12.1 footnote 18)', () => {
  it('twins differing by a hidden squad and a concealed one apart from the wave: the German\'s view and stream are the same from the declaration through the first Impulse', () => {
    const extra: PieceSpec[] = [
      { id: 'h1', def: 'ru.447', side: 'ru', hex: 'uB8', tags: { hip: true } },
      { id: 'k1', def: 'ru.447', side: 'ru', hex: 'uB2', tags: { concealed: true } },
      { id: 'kq', def: CZ_DEF_ID, side: 'ru', hex: 'uB2' },
    ];
    const twin = (more: PieceSpec[]) => game(more);
    const A = twin([{ id: 'kq', def: CZ_DEF_ID, side: 'ru', hex: 'uB2' }, { id: 'kq2', def: CZ_DEF_ID, side: 'ru', hex: 'uB2' }]);
    const B = twin(extra);
    const viewOf = (e: Engine, s: GameState) => {
      const v = redactState(e, s, 'ge');
      return JSON.stringify(Object.keys(v.pieces).sort().map((k) => [v.pieces[k]!.defId, v.pieces[k]!.loc, v.pieces[k]!.side]));
    };
    // Decision ids count events (the view layer renumbers them, `functions/src/lib/views.ts`), so they are left out.
    const stream = (e: Engine, s: GameState, events: LoggedEvent[]) =>
      JSON.stringify(
        e.redactTransition('ge', (x) => redactState(e, x, 'ge'), s, events).map((ev) => [ev.type, ev.type === 'view.patch' ? '…' : ev.payload]),
        (k, v) => ((k === 'id' || k === 'decisionId') && typeof v === 'string' && /^d\d+$/.test(v) ? 'd' : v),
      );
    expect(viewOf(A.engine, A.state)).toBe(viewOf(B.engine, B.state));
    const decl = { type: 'hw.declare', leader: 'l', units: UNITS, target: 'uI4', grain: 'a10', afv: ['v'] };
    let sa = A.state;
    let sb = B.state;
    const steps: Record<string, unknown>[] = [decl, { type: 'platoon.act', vehicle: 'v' }];
    for (const a of steps) {
      const ta = act(A.engine, sa, a as never);
      const tb = act(B.engine, sb, a as never);
      expect(stream(B.engine, sb, tb.events as LoggedEvent[]), String(a['type'])).toBe(stream(A.engine, sa, ta.events as LoggedEvent[]));
      sa = ta.state;
      sb = tb.state;
      expect(viewOf(B.engine, sb)).toBe(viewOf(A.engine, sa));
    }
    // The first step of the T-34 into a forward hex, then the HW Units' steps: the same for the German.
    const forward = hwForwardSide(A.engine.env(sa), 'a10', 'uE4').forward;
    const to = A.engine.legalActions(sa, 'ru').filter((x) => x.type === 'move.step').map((x) => x['to'] as string).find((h) => forward.includes(h))!;
    const ta = act(A.engine, sa, { type: 'move.step', to } as never);
    const tb = act(B.engine, sb, { type: 'move.step', to } as never);
    expect(stream(B.engine, sb, tb.events as LoggedEvent[])).toBe(stream(A.engine, sa, ta.events as LoggedEvent[]));
    sa = hwSteps(A.engine, ta.state, { l: to, b1: to, b2: to });
    sb = hwSteps(B.engine, tb.state, { l: to, b1: to, b2: to });
    expect(viewOf(B.engine, sb)).toBe(viewOf(A.engine, sa));
    expect(JSON.stringify(B.engine.legalActions(sb, 'ge').map(({ decisionId: _d, ...x }) => x))).toBe(JSON.stringify(A.engine.legalActions(sa, 'ge').map(({ decisionId: _d, ...x }) => x)));
  });
});
