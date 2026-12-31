import { describe, expect, it } from 'vitest';
import type { Action, Ctx, LoggedEvent, RuleModule } from '@asl/engine';
import { ASL_TESTBED_CONCEALMENT_VEHICLES_SCENARIO, fixtureActions, newGame } from '@asl/content';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, czAt, moveState, piecesModule, redactState, sk1CoreModules, sk2CoreModules, sk3CoreModules, turnModule } from '@asl/rules';
import { GE_VS_BR, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { moveBadgeText, movesAsEntries } from '../src/game/cz58Move';
import { describeEvents } from '../src/game/describe';

/*
 * "Moves as …" on an own 5/8" Dummy stack's wheel (ASLRB A12.11; Q&A [K33] to A9.8 & A12.11): one entry per vehicle type of
 * the side still in play, greyed with the engine's reason; a stack claiming an Emplaced Gun shows one greyed entry that says
 * why it does not move. And the log lines of a 5/8" Dummy stack's removals.
 */
function dummyBed() {
  const g = newGame(ASL_TESTBED_CONCEALMENT_VEHICLES_SCENARIO, 'cz58-move-wheel');
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, 'cz58-dummy')) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
}
const check = (engine: ReturnType<typeof dummyBed>['engine'], s: ReturnType<typeof dummyBed>['s']) => (a: Record<string, unknown>) => engine.validate(s, { ...a, side: 'ru', decisionId: engine.currentDecision(s)!.id } as Action);

describe('"Moves as …" (A12.11)', () => {
  it('offers the T-34 M41 its side has in play, with its MP; then it drives', () => {
    const { engine, s } = dummyBed();
    const env = engine.env(s);
    const stack = czAt(env, 'uN4', 'ru');
    const entries = movesAsEntries(env, 'ru', stack, check(engine, s));
    expect(entries.map((e) => [e.label, e.disabled])).toEqual([['Moves as a T-34 M41 · 17 MP', false], ['Moves as a T-34 M41 in Reverse · 17 MP', false]]);
    expect(entries[1]!.hint).toMatch(/in Reverse: into the two hexes behind it/);
    expect(entries[0]!.hint).toMatch(/never the type \(ASLRB A12\.11, A12\.16\)/);
    const t = engine.submit(s, { ...entries[0]!.action, side: 'ru', decisionId: engine.currentDecision(s)!.id } as Action);
    expect((t.state.ext['sk1.move'] as { czAs?: string }).czAs).toBe('ru.T34M41');
  });

  it('greyed with the engine\'s reason: a stack claiming an Emplaced Gun, or one that has moved', () => {
    const { engine, s } = dummyBed();
    const env = engine.env(s);
    const gunClaim = czAt(env, 'uN4', 'ru').map((p) => ({ ...p, tags: { ...p.tags, czClaim: 'gun' } }));
    const s2 = { ...s, pieces: { ...s.pieces, ...Object.fromEntries(gunClaim.map((p) => [p.id, p])) } };
    const e = movesAsEntries(engine.env(s2), 'ru', gunClaim, check(engine, s2));
    expect(e).toHaveLength(1);
    expect(e[0]).toMatchObject({ label: 'Moves as …', disabled: true, hint: expect.stringMatching(/claiming an Emplaced Gun does not move \(A12\.11\)/) });
    const moved = czAt(env, 'uN4', 'ru').map((p) => ({ ...p, tags: { ...p.tags, moved: true } }));
    const s3 = { ...s, pieces: { ...s.pieces, ...Object.fromEntries(moved.map((p) => [p.id, p])) } };
    expect(movesAsEntries(engine.env(s3), 'ru', moved, check(engine, s3))[0]).toMatchObject({ disabled: true, hint: expect.stringMatching(/already moved/) });
  });

  it('no entry over real units, nor on the other side\'s stand-in', () => {
    const { engine, s } = dummyBed();
    const env = engine.env(s);
    const real = Object.values(s.pieces).filter((p) => p.side === 'ru' && p.defId === 'ru.447').slice(0, 1).map((p) => ({ ...p, tags: { ...p.tags, concealed: true } }));
    expect(real).toHaveLength(1);
    expect(movesAsEntries(env, 'ru', [...czAt(env, 'uN4', 'ru'), ...real], check(engine, s))).toEqual([]);
    expect(movesAsEntries(env, 'ge', czAt(env, 'uN4', 'ru'), check(engine, s))).toEqual([]);
  });
});

describe('log lines of a 5/8" Dummy stack (A12.11, D9.4, C3.31)', () => {
  it('each removal and showing names its cause and rule', () => {
    const { engine, s } = dummyBed();
    const env = engine.env(s);
    const ev = (type: string, payload: Record<string, unknown>): LoggedEvent => ({ type, payload, seq: 1 }) as LoggedEvent;
    const text = (e: LoggedEvent) => describeEvents(env, [e], 'ru').map((l) => l.text).join(' ');
    expect(text(ev('asl.cz.dummyRemoved', { loc: 'uN4', side: 'ru', reason: 'vehicleMoved', n: 2 }))).toMatch(/spent MP, as the vehicle it claims.*A12\.11, A12\.2, Case B/);
    expect(text(ev('asl.cz.dummyRemoved', { loc: 'uN4', side: 'ru', reason: 'caseH', n: 2 }))).toMatch(/Case H/);
    expect(text(ev('asl.cz.dummyRemoved', { loc: 'uN4', side: 'ru', reason: 'motion', n: 2 }))).toMatch(/in Motion/);
    expect(text(ev('asl.cz.dummyRemoved', { loc: 'uN4', side: 'ru', reason: 'strip', n: 2 }))).toMatch(/A12\.14/);
    expect(text(ev('asl.cz.dummyRemoved', { loc: 'uN4', side: 'ru', reason: 'hit', n: 2 }))).toMatch(/hit by ordnance.*A12\.11 & D4\.2/);
    expect(text(ev('asl.cz.dummyRemoved', { loc: 'uN4', side: 'ru', reason: 'hindrance', n: 2 }))).toMatch(/D9\.4/);
    expect(text(ev('asl.cz.shown', { loc: 'uN4', side: 'ru', def: 'ru.T34M41', reason: 'hindrance' }))).toMatch(/no Dummy stack \(ASLRB D9\.4\)/);
    expect(text(ev('asl.cz.shown', { loc: 'uN4', side: 'ru', def: 'ru.T34M41', reason: 'paatc' }))).toMatch(/A12\.41/);
    expect(text(ev('asl.cz.noVehicle', { loc: 'uN4', side: 'ru', weapon: 'x' }))).toMatch(/strikes no vehicle.*C3\.31/);
  });
});

describe('the moving badge of a 5/8" "?" (A12.16, A12.11)', () => {
  const badge = (engine: ReturnType<typeof dummyBed>['engine'], s: ReturnType<typeof dummyBed>['s'], viewer: 'ru' | 'ge') => {
    const ms = moveState(engine.env(redactState(engine, s, viewer)))!;
    return moveBadgeText(ms, ms.units.filter((u) => s.pieces[u]));
  };
  const go = (engine: ReturnType<typeof dummyBed>['engine'], s: ReturnType<typeof dummyBed>['s'], a: Record<string, unknown>) => engine.submit(s, { ...a, side: 'ru', decisionId: engine.currentDecision(s)!.id } as Action).state;

  it('the other side reads the MP spent only, a Dummy moving as a T-34 and a real concealed T-34 alike', () => {
    const { engine, s } = dummyBed();
    const dummy = go(engine, s, movesAsEntries(engine.env(s), 'ru', czAt(engine.env(s), 'uN4', 'ru'), () => null)[0]!.action);
    const dummyStarted = engine.legalActions(dummy, 'ru').find((a) => a.type === 'vmove.start');
    const d = dummyStarted ? go(engine, dummy, dummyStarted) : dummy;

    const g = newGame(ASL_TESTBED_CONCEALMENT_VEHICLES_SCENARIO, 'cz58-move-badge');
    let r = g.state;
    for (const a of fixtureActions(g.engine, r, 'cz58-move')) r = g.engine.submit(r, a).state;
    const t34 = Object.values(r.pieces).find((p) => p.defId === 'ru.T34M41')!.id;
    // The German 4-6-7s that see it broken: no Good Order LOS, so its start keeps the "?" (A12.121 vehicle row).
    const broken = Object.values(r.pieces).filter((p) => p.side === 'ge' && p.loc.kind === 'hex' && p.defId === 'ge.467').map((p) => ({ ...p, tags: { ...p.tags, broken: true } }));
    r = { ...r, pieces: { ...r.pieces, ...Object.fromEntries(broken.map((p) => [p.id, p])) } };
    r = go(g.engine, r, { type: 'vmove.start', vehicle: t34 });
    expect(r.pieces[t34]!.tags['concealed']).toBe(true);

    expect(badge(engine, d, 'ge')).toMatch(/^MP spent \d+$/);
    expect(badge(g.engine, r, 'ge')).toBe('MP spent 1');
    expect(badge(engine, d, 'ge')).not.toMatch(/17/);
    // Its owner reads the MP left of the type's allowance.
    expect(badge(g.engine, r, 'ru')).toMatch(/^MP \d+\/17$/);
    expect(badge(engine, d, 'ru')).toMatch(/^MP \d+\/17$/);
  });
});

describe('a hidden Gun out of Concealment Terrain placed beneath a "?" (A12.34)', () => {
  it('the other side reads a "?" placed, never the Gun nor "16 hexes"; its owner reads the Gun going beneath the "?"', () => {
    const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules];
    const arrive: RuleModule = { id: 'test.arrive', install: (r) => r.action<Action & { id: string; hex: string }>({ type: 'test.arrive', decisionKinds: ['phase'], resolve: (ctx: Ctx, a) => ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex } }) }) };
    const { engine, state } = makeEngine({
      board: 'z',
      scenario: GE_VS_BR,
      modules: [...ASL, arrive],
      startPhase: 'PFPh',
      counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
      terrain: { zL1: { terrain: 'woods' }, zL2: { terrain: 'woods' }, zM2: { terrain: 'woods' } },
      pieces: [
        { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'zK5', tags: { hip: true } },
        { id: 'g', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 4, emplaced: true, hip: true } },
        { id: 'w1', def: 'br.457', side: 'br', hex: 'zM1' },
      ],
      seed: 'a1234',
    });
    const t = act(engine, state, { type: 'test.arrive', id: 'w1', hex: 'zCC5' } as never);
    const env = engine.env(t.state);
    const brLog = describeEvents(env, t.events as LoggedEvent[], 'br').map((l) => l.text).join('\n');
    expect(brLog).toMatch(/A "\?" is placed in K5: .*\(ASLRB A12\.34\)/);
    expect(brLog).not.toMatch(/AT|Gun|2-2-8|16 hexes/);
    const geLog = describeEvents(env, t.events as LoggedEvent[], 'ge').map((l) => l.text).join('\n');
    expect(geLog).toMatch(/Hidden .* in K5 goes beneath a "\?".*\(ASLRB A12\.34\)/);
    expect(geLog).not.toMatch(/16 hexes/);
  });
});
