import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_CA, CZ_CLAIM, CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, controlState, czAt, czStandingChoice, hiddenUnitsModule, piecesModule, redactState, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView } from './helpers';

/*
 * A12.41 for hidden units: "Should an 'unbroken' (12.1) vehicle enter a concealed enemy's Location without using Bypass or a
 * woods-road, all concealed enemy Personnel [EXC: those exempt from PAATC] in that Location must instantly either be revealed
 * voluntarily (12.14) or take one combined PAATC ... If that PAATC is failed, all those subjected to it are immediately pinned
 * and revealed ... if the PAATC is passed, those concealed units remain concealed"; A12.3: "Hidden Status is considered the
 * equal of concealment"; Q&A [K33-ML] to A12.41: HIP units that pass the PAATC stay HIP, and HIP units immune to PAATC need
 * not be announced. A12.4: no concealed unit (so no hidden one) bars a vehicle's entry.
 *
 * Board z is Open Ground but for the brush of zK5, where the card lets the Germans hide units. The Russian T-34 starts in zK6
 * and steps into zK5; a broken German in zA1 keeps the game going.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, hiddenUnitsModule];
const scenario = (spots: string[] = ['zK5']) => ({
  firstSide: 'ru',
  date: '20 August 1942',
  month: 8,
  sides: [
    { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
    { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
  ],
  forces: [{ id: 'ge', side: 'ge', units: [], setup: { kind: 'area', description: 'test', hexes: spots } }],
  ssr: [{ module: 'hidden-units', params: { side: 'ge', quota: 2 }, text: 'HIP' }],
});
const T34: PieceSpec = { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'zK6', tags: { vca: 0, ca: 0 } };
const KEEP: PieceSpec = { id: 'g9', def: 'ge.467', side: 'ge', hex: 'zA1', tags: { broken: true } };
const hid = (id: string, def: string, tags: PieceSpec['tags'] = {}, hex = 'zK5'): PieceSpec => ({ id, def, side: 'ge', hex, tags: { hip: true, ...tags } });
const bed = (pieces: PieceSpec[], opts: { dice?: number[]; spots?: string[]; terrain?: Record<string, HexTerrainSpec>; mover?: PieceSpec[]; roads?: [string, string][] } = {}) =>
  makeEngine({
    board: 'z',
    scenario: scenario(opts.spots) as never,
    modules: ASL,
    startPhase: 'MPh',
    counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
    terrain: opts.terrain ?? { zK5: { terrain: 'brush' } },
    pieces: [...(opts.mover ?? [T34]), KEEP, ...pieces],
    seed: 'hipPaatc',
    ...(opts.roads ? { roadHexsides: opts.roads } : {}),
    ...(opts.dice ? { dice: opts.dice } : {}),
  });

/** A run of actions, each answered by the owner of the decision then open; collects the events. */
class Run {
  events: LoggedEvent[] = [];
  steps: { before: GameState; events: LoggedEvent[] }[] = [];
  constructor(
    readonly engine: Engine,
    public s: GameState,
  ) {}
  go(a: Record<string, unknown>) {
    const d = this.engine.currentDecision(this.s)!;
    const t = this.engine.submit(this.s, { side: d.owner, decisionId: d.id, ...a } as Action);
    this.steps.push({ before: this.s, events: t.events as LoggedEvent[] });
    this.events.push(...(t.events as LoggedEvent[]));
    this.s = t.state;
    return this;
  }
  /** The German lets his Defensive First Fire chances go, and forces nothing out (A12.14 with A12.2). */
  pass() {
    for (;;) {
      const d = this.engine.currentDecision(this.s);
      if (d?.kind === 'firstFire') this.go({ type: 'defPass' });
      else if (d?.kind === 'asl.cz.window' && (d.data as { window: string }).window === 'forceOut') this.go({ type: 'cz.window', choice: { yes: false } });
      else return this;
    }
  }
  get decision() {
    return this.engine.currentDecision(this.s);
  }
  of(type: string) {
    return this.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
  }
}
/** The T-34 starts and steps into zK5: the PAATC window is then open (or the step is done). */
const enter = (b: { engine: Engine; state: GameState }) => new Run(b.engine, b.state).go({ type: 'vmove.start', vehicle: 't34' }).pass().go({ type: 'move.step', to: 'zK5' });
const isHid = (s: GameState, id: string) => s.pieces[id]?.tags['hip'] === true;
const windowOf = (r: Run) => (r.decision?.kind === 'asl.cz.window' ? (r.decision.data as { window: string; units?: string[]; stacks?: string[] }) : null);

describe('A12.41 with A12.3: an enemy vehicle entering the Location of hidden units', () => {
  it('the PAATC window opens where the card lets the side hide units, whether one is there or not; nothing there: nothing rolled, the vehicle enters', () => {
    const empty = enter(bed([]));
    expect(windowOf(empty)?.window).toBe('paatc');
    expect(windowOf(empty)?.units).toEqual([]);
    empty.go({ type: 'cz.window', choice: { yes: false } });
    expect(empty.of('dice.rolled').filter((d) => /PAATC/.test(String(d['label'])))).toEqual([]);
    expect(empty.s.pieces['t34']!.loc).toMatchObject({ kind: 'hex', hex: 'zK5' });
    // Not where the card lets no unit hide (and no "?" stands).
    const elsewhere = enter(bed([], { spots: ['zA10'] }));
    expect(windowOf(elsewhere)).toBeNull();
    expect(elsewhere.s.pieces['t34']!.loc).toMatchObject({ hex: 'zK5' });
  });

  it('passed: the hidden squad and leader stay hidden (Q&A [K33-ML] to A12.41: "HIP"), the vehicle enters and goes on; no reveal', () => {
    // 4-6-7 Morale Level 7, the 9-1 leader's -1: DR 8 - 1 = 7 passes.
    const r = enter(bed([hid('g1', 'ge.467'), hid('l1', 'ge.L91')], { dice: [4, 4] }));
    expect(windowOf(r)?.units).toEqual(['g1', 'l1']);
    r.go({ type: 'cz.window', choice: { yes: false } });
    // The dice are public, as the dice of any roll are (both seats' logs show them); the Morale and any DRM are not.
    expect(r.of('asl.cz.paatc')).toEqual([{ loc: 'zK5', side: 'ge', vehicle: 't34', passed: true, dr: [4, 4] }]);
    expect(isHid(r.s, 'g1') && isHid(r.s, 'l1')).toBe(true);
    expect(r.s.pieces['g1']!.tags['pinned']).toBeUndefined();
    expect(r.of('sk2.hip.unitRevealed')).toEqual([]);
    expect(r.s.pieces['t34']!.loc).toMatchObject({ hex: 'zK5' });
    expect(czAt(r.engine.env(r.s), 'zK5', 'ge')).toEqual([]);
    // The T-34 may move on (A12.4).
    r.pass();
    expect(r.engine.legalActions(r.s, 'ru').some((a) => a.type === 'move.step')).toBe(true);
  });

  it('failed: all those subjected to it are pinned and revealed', () => {
    const r = enter(bed([hid('g1', 'ge.467'), hid('l1', 'ge.L91')], { dice: [5, 4] }));
    r.go({ type: 'cz.window', choice: { yes: false } });
    expect(r.of('asl.cz.paatc')[0]).toMatchObject({ passed: false });
    for (const id of ['g1', 'l1']) {
      expect(isHid(r.s, id), id).toBe(false);
      expect(r.s.pieces[id]!.tags['concealed'], id).toBeUndefined();
      expect(r.s.pieces[id]!.tags['pinned'], id).toBe(true);
    }
    expect(r.of('sk2.hip.unitRevealed').map((p) => p['reason'])).toEqual(['paatc', 'paatc']);
  });

  it('revealed voluntarily rather than the PAATC (A12.14): no dice; the standing order of a hidden unit answers it', () => {
    const r = enter(bed([hid('g1', 'ge.467')]));
    r.go({ type: 'cz.window', choice: { yes: true } });
    expect(r.of('dice.rolled').filter((d) => /PAATC/.test(String(d['label'])))).toEqual([]);
    expect(isHid(r.s, 'g1')).toBe(false);
    expect(r.s.pieces['g1']!.tags['pinned']).toBeUndefined();
    expect(r.of('sk2.hip.unitRevealed').map((p) => p['reason'])).toEqual(['voluntary']);
    // "Reveal rather than PAATC" set on the hidden unit answers the window when nobody asks.
    const w = enter(bed([hid('g1', 'ge.467')])).decision!;
    expect(czStandingChoice(w, { orders: { g1: { revealPaatc: true } } }, () => [])).toEqual({ yes: true });
    expect(czStandingChoice(w, {}, () => [])).toEqual({ yes: false });
  });

  it('[EXC: those exempt from PAATC]: a berserk hidden unit takes none and is not announced (Q&A [K33-ML]); a hidden vehicle takes none and stays hidden', () => {
    const r = enter(bed([hid('g1', 'ge.467', { berserk: true }), hid('pz', 'ge.pzivf2', { vca: 3, ca: 3 })]));
    expect(windowOf(r)?.units).toEqual([]);
    r.go({ type: 'cz.window', choice: { yes: false } });
    expect(r.of('dice.rolled').filter((d) => /PAATC/.test(String(d['label'])))).toEqual([]);
    expect(isHid(r.s, 'g1') && isHid(r.s, 'pz')).toBe(true);
    expect(r.s.pieces['t34']!.loc).toMatchObject({ hex: 'zK5' });
  });

  it('a hidden Gun\'s crew takes it; passed, crew and Gun stay hidden and the vehicle is not turned back (A12.4); failed, both come out (A12.2)', () => {
    const gun = (): PieceSpec[] => [hid('c1', 'ge.228c'), { id: 'g', def: 'ge.AT75Lsa', side: 'ge', heldBy: 'c1', tags: { hip: true, ca: 3, emplaced: true } }];
    const pass = enter(bed(gun(), { dice: [3, 3] }));
    expect(windowOf(pass)?.units).toEqual(['c1']);
    pass.go({ type: 'cz.window', choice: { yes: false } });
    expect(isHid(pass.s, 'c1') && isHid(pass.s, 'g')).toBe(true);
    expect(pass.of('sk2.hip.bounce')).toEqual([]);
    expect(pass.s.pieces['t34']!.loc).toMatchObject({ hex: 'zK5' });
    const fail = enter(bed(gun(), { dice: [6, 6] }));
    fail.go({ type: 'cz.window', choice: { yes: false } });
    expect(isHid(fail.s, 'c1') || isHid(fail.s, 'g')).toBe(false);
    expect(fail.s.pieces['c1']!.tags['pinned']).toBe(true);
  });

  it('a "?" stack and hidden units in one Location take one combined PAATC at the lowest Morale Level among them', () => {
    // A concealed 2-4-7 HS (Morale Level 7) beneath a "?" and a hidden 4-6-7: DR 8 fails both.
    const r = enter(bed([hid('g1', 'ge.467'), { id: 'h1', def: 'ge.247', side: 'ge', hex: 'zK5', tags: { concealed: true } }, { id: 'q1', def: CZ_DEF_ID, side: 'ge', hex: 'zK5' }], { dice: [4, 4] }));
    expect(windowOf(r)).toMatchObject({ stacks: ['zK5'], units: ['g1'] });
    r.go({ type: 'cz.window', choice: { yes: false } });
    expect(r.of('dice.rolled').filter((d) => /PAATC/.test(String(d['label'])))).toHaveLength(1);
    expect(r.of('asl.cz.paatc')[0]).toMatchObject({ passed: false });
    expect(r.s.pieces['h1']!.tags['concealed']).toBeUndefined();
    expect(isHid(r.s, 'g1')).toBe(false);
  });

  it('along a woods-road (A12.41 "without using ... a woods-road"): no window, and the hidden units are not revealed either', () => {
    const terrain: Record<string, HexTerrainSpec> = { zK6: { terrain: 'open', features: ['road:dirt'] }, zK5: { terrain: 'woods', features: ['road:dirt', 'woods-road'] } };
    const r = enter(bed([hid('g1', 'ge.467')], { terrain, roads: [['zK6', 'zK5'], ['zK5', 'zK4']] }));
    expect(r.s.pieces['t34']!.loc).toMatchObject({ hex: 'zK5' });
    expect((r.s.ext['sk1.move'] as { viaRoad?: boolean }).viaRoad).toBe(true);
    expect(windowOf(r)).toBeNull();
    expect(isHid(r.s, 'g1')).toBe(true);
    expect(r.of('sk2.hip.unitRevealed')).toEqual([]);
  });
});

describe('A12.41 with A12.15, A12.16: a concealed mover as a vehicle into a hidden unit\'s Location', () => {
  const realTank: PieceSpec[] = [
    { id: 'qa', def: CZ5_DEF_ID, side: 'ru', hex: 'zK6' },
    { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'zK6', tags: { vca: 0, ca: 0, concealed: true } },
  ];
  const OTHER: PieceSpec = { id: 't2', def: 'ru.T34M43', side: 'ru', hex: 'zA10', tags: { vca: 0, ca: 0 } };
  const dummy: PieceSpec[] = [OTHER, ...['qa', 'qb'].map((id) => ({ id, def: CZ5_DEF_ID, side: 'ru', hex: 'zK6', tags: { [CZ_CLAIM]: 'vehicle', [CZ_CA]: 0 } }))];
  const start = (mover: PieceSpec[], pieces: PieceSpec[]) => {
    const b = bed(pieces, { mover, dice: [3, 3] });
    const r = new Run(b.engine, b.state);
    if (mover.some((p) => p.id === 't34')) r.go({ type: 'vmove.start', vehicle: 't34' });
    else r.go({ type: 'cz.movesAs', units: ['qa', 'qb'], as: 'ru.T34M43' });
    return r.pass().go({ type: 'move.step', to: 'zK5' });
  };

  it('a hidden squad there: the DEFENDER\'s costless demand removes a 5/8" Dummy stack before it enters, and shows a real vehicle, which keeps its "?"', () => {
    const d = start(dummy, [hid('g1', 'ge.467')]);
    expect(d.of('asl.cz.dummyRemoved').map((p) => p['reason'])).toEqual(['detection']);
    expect(windowOf(d)).toBeNull();
    expect(isHid(d.s, 'g1')).toBe(true);
    const real = start(realTank, [hid('g1', 'ge.467')]);
    expect(windowOf(real)?.window).toBe('paatc');
    // The window suspends the step; it resolves again with the answer, the showing first.
    real.go({ type: 'cz.window', choice: { yes: false } });
    expect(real.of('asl.cz.shown')).toEqual([{ loc: 'zK6', side: 'ru', def: 'ru.T34M43', reason: 'paatc' }]);
    expect(real.s.pieces['t34']!.tags['concealed']).toBe(true);
    expect(isHid(real.s, 'g1')).toBe(true);
  });

  it('nothing hidden there (or only an exempt unit): neither is asked anything, and both enter alike (the window opens on the card\'s spot)', () => {
    for (const pieces of [[], [hid('g1', 'ge.467', { berserk: true })]]) {
      const d = start(dummy, pieces);
      const real = start(realTank, pieces);
      expect(d.of('asl.cz.dummyRemoved')).toEqual([]);
      expect(real.of('asl.cz.shown')).toEqual([]);
      expect(windowOf(d)?.window).toBe('paatc');
      expect(windowOf(real)?.window).toBe('paatc');
      d.go({ type: 'cz.window', choice: { yes: false } });
      real.go({ type: 'cz.window', choice: { yes: false } });
      expect(d.of('asl.cz.dummyRemoved')).toEqual([]);
      expect(real.of('asl.cz.shown')).toEqual([]);
      expect(czAt(d.engine.env(d.s), 'zK5', 'ru').map((p) => p.id).sort()).toEqual(['qa', 'qb']);
      expect(real.s.pieces['t34']!.loc).toMatchObject({ hex: 'zK5' });
    }
  });
});

/**
 * The Russian seat's and a spectator's view and raw stream. Both leave out only the record that a PAATC was taken against
 * the T-34 in its Location: the PAATC dice already disclosed it, and it is what lets the T-34 Overrun there (A12.41, D7.1).
 */
const PAATC_REC = 'asl.ovr.paatc';
const noRec = (json: string): string =>
  JSON.stringify(JSON.parse(json), (k, v: unknown) => (k === PAATC_REC ? undefined : Array.isArray(v) ? v.filter((e) => !(e && typeof e === 'object' && (e as { type?: string }).type === PAATC_REC)) : v));
const view = (engine: Engine, s: GameState) => ['ru', null].map((v) => noRec(seatView(engine, s, v))).join('\n');
const stream = (engine: Engine, before: GameState, events: LoggedEvent[]) => ['ru', null].map((v) => noRec(seatStream(engine, before, events, v))).join('\n');

describe('Twins (A12.1 footnote 18): a hidden squad passing the PAATC against no squad at all, as the Russian and a spectator see it', () => {
  it('identical up to the PAATC dice, and again after them through the MPh, its end and the T-34 driving off: Control included', () => {
    // The hidden squad passes (DR 6); then the T-34 stops in zK5 for a while and drives on to zK4.
    const A = bed([hid('g1', 'ge.467')], { dice: [3, 3, ...Array(20).fill(3)] });
    const B = bed([], { dice: [3, 3, ...Array(20).fill(3)] });
    const ra = new Run(A.engine, A.state);
    const rb = new Run(B.engine, B.state);
    expect(view(A.engine, ra.s)).toBe(view(B.engine, rb.s));
    const both = (a: Record<string, unknown>, label: string, publicMoment = false) => {
      ra.go(a);
      rb.go(a);
      const sa = ra.steps.at(-1)!;
      const sb = rb.steps.at(-1)!;
      if (!publicMoment) expect(stream(A.engine, sa.before, sa.events), label).toBe(stream(B.engine, sb.before, sb.events));
      expect(view(A.engine, ra.s), label).toBe(view(B.engine, rb.s));
      while (ra.decision?.kind === 'firstFire' && rb.decision?.kind === 'firstFire') both({ type: 'defPass' }, `${label} pass`);
    };
    both({ type: 'vmove.start', vehicle: 't34' }, 'start');
    both({ type: 'move.step', to: 'zK5' }, 'step into zK5');
    expect(windowOf(ra)?.window).toBe('paatc');
    // The public moment: the hidden squad's PAATC dice (the rules' own disclosure), and with them the record that a PAATC
    // was taken against this T-34 here, which lets it Overrun the Location (A12.41, D7.1). The rest of the transition reads alike.
    ra.go({ type: 'cz.window', choice: { yes: false } });
    rb.go({ type: 'cz.window', choice: { yes: false } });
    const sa = stream(A.engine, ra.steps.at(-1)!.before, ra.steps.at(-1)!.events);
    const sb = stream(B.engine, rb.steps.at(-1)!.before, rb.steps.at(-1)!.events);
    const withoutPaatc = (x: string) => x.split('\n').map((one) => JSON.stringify((JSON.parse(one) as { type: string; payload: { label?: string } }[]).filter((e) => e.type !== 'asl.cz.paatc' && !(e.type === 'dice.rolled' && /PAATC/.test(String(e.payload.label)))))).join('\n');
    expect(withoutPaatc(sa)).toBe(withoutPaatc(sb));
    expect(view(A.engine, ra.s)).toBe(view(B.engine, rb.s));
    // The truth differs (a hidden Good Order MMC denies the AFV the hex, A26.12), the Russian's Control does not.
    expect(controlState(A.engine.env(ra.s)).hexes['zK5']).not.toBe('ru');
    expect(controlState(B.engine.env(rb.s)).hexes['zK5']).toBe('ru');
    expect(controlState(A.engine.env(redactState(A.engine, ra.s, 'ru'))).hexes['zK5']).toBe('ru');
    while (ra.decision?.kind === 'firstFire') {
      ra.go({ type: 'defPass' });
      rb.go({ type: 'defPass' });
    }
    both({ type: 'vmove.stop' }, 'stop');
    both({ type: 'vmove.start', vehicle: 't34' }, 'start again');
    both({ type: 'move.step', to: 'zK4' }, 'drive off to zK4');
    expect(isHid(ra.s, 'g1')).toBe(true);
  });
});

describe('Twins: a 5/8" Dummy stack and a concealed T-34 driving into the card\'s hiding spot with nothing hidden there', () => {
  it('the German seat\'s and a spectator\'s view and stream are the same through the start, the step, the window and its answer', () => {
    const OTHER: PieceSpec = { id: 't2', def: 'ru.T34M43', side: 'ru', hex: 'zA10', tags: { vca: 0, ca: 0 } };
    const real = bed([], { mover: [OTHER, { id: 'qa', def: CZ5_DEF_ID, side: 'ru', hex: 'zK6' }, { id: 'qb', def: CZ5_DEF_ID, side: 'ru', hex: 'zK6' }, { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'zK6', tags: { vca: 0, ca: 0, concealed: true } }] });
    const dummy = bed([], { mover: [OTHER, ...['qa', 'qb', 'qc'].map((id) => ({ id, def: CZ5_DEF_ID, side: 'ru', hex: 'zK6', tags: { [CZ_CLAIM]: 'vehicle', [CZ_CA]: 0 } }))] });
    // The German seat and a spectator.
    const geView = (engine: Engine, s: GameState) => ['ge', null].map((v) => seatView(engine, s, v)).join('\n');
    const geStream = (engine: Engine, before: GameState, events: LoggedEvent[]) => ['ge', null].map((v) => seatStream(engine, before, events, v)).join('\n');
    const ra = new Run(real.engine, real.state).go({ type: 'vmove.start', vehicle: 't34' });
    const rb = new Run(dummy.engine, dummy.state).go({ type: 'cz.movesAs', units: ['qa', 'qb', 'qc'], as: 'ru.T34M43' });
    const same = (label: string) => {
      const a = ra.steps.at(-1)!;
      const b = rb.steps.at(-1)!;
      expect(geStream(real.engine, a.before, a.events), label).toBe(geStream(dummy.engine, b.before, b.events));
      expect(geView(real.engine, ra.s), label).toBe(geView(dummy.engine, rb.s));
    };
    same('start');
    for (const [a, b] of [[ra, rb]] as const) {
      a.pass();
      b.pass();
    }
    ra.go({ type: 'move.step', to: 'zK5' });
    rb.go({ type: 'move.step', to: 'zK5' });
    same('step: the window');
    expect(windowOf(ra)?.window).toBe('paatc');
    ra.go({ type: 'cz.window', choice: { yes: false } });
    rb.go({ type: 'cz.window', choice: { yes: false } });
    same('answered');
  });
});

describe('A12.41 across turns: the hidden squad passes, stays hidden beside the T-34, comes out beneath a "?" at the CCPh (A11.19), and plays on', () => {
  /** Every decision answered with its pass (a window: no, nobody, nothing), or the end of the phase, until `phase` of `attacker`. */
  function until(engine: Engine, s0: GameState, phase: string, attacker: string, events: LoggedEvent[] = []): GameState {
    let s = s0;
    for (let i = 0; i < 400; i++) {
      if (s.phase === phase && s.attacker === attacker) return s;
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const quiet = legal.find((a) => a.type === 'cz.window' && JSON.stringify(a['choice']) !== '{"yes":true}' && !((a['choice'] as { units?: unknown[]; locs?: unknown[] }).units?.length || (a['choice'] as { locs?: unknown[] }).locs?.length));
      const pick = ['defPass', 'move.end'].map((t) => legal.find((a) => a.type === t)).find(Boolean) ?? quiet ?? legal.find((a) => a.type === 'cc.declare' && (a['attacks'] as unknown[]).length === 0) ?? legal.find((a) => a.type === 'endPhase') ?? legal[0]!;
      const t = engine.submit(s, pick);
      events.push(...(t.events as LoggedEvent[]));
      s = t.state;
    }
    throw new Error(`never reached ${phase}`);
  }

  it('the next Player Turn: the squad moves and fires, the T-34 moves on; no window or record left', () => {
    const r = enter(bed([hid('g1', 'ge.467')], { dice: [3, 3, ...Array(60).fill(4)] }));
    r.go({ type: 'cz.window', choice: { yes: false } });
    expect(isHid(r.s, 'g1')).toBe(true);
    const events: LoggedEvent[] = [];
    let s = until(r.engine, r.s, 'CCPh', 'ru', events);
    // The CCPh: a hidden unit in a Location with an enemy unit goes beneath a "?" at its start (A11.19).
    s = until(r.engine, s, 'RPh', 'ge', events);
    expect(isHid(s, 'g1')).toBe(false);
    expect(events.some((e) => e.type === 'sk4.concealment.gained' && (e.payload as { units: string[] }).units.includes('g1'))).toBe(true);
    expect(s.ext['asl.cz.window']).toBeUndefined();
    s = until(r.engine, s, 'PFPh', 'ge');
    expect(Object.keys(s.pieces['g1']!.tags).filter((k) => k !== 'concealed')).toEqual([]);
    const shot = r.engine.legalActions(s, 'ge').find((a) => a.type === 'fire' || a.type === 'fire.declare');
    expect(shot).toBeDefined();
    s = until(r.engine, s, 'MPh', 'ru');
    expect(r.engine.legalActions(s, 'ru').some((a) => a.type === 'vmove.start' && a['vehicle'] === 't34')).toBe(true);
  });
});
