import { describe, expect, it } from 'vitest';
import type { Action, GameState, LoggedEvent } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import { moveState } from '@asl/rules';
import { describeEvents, rollLabel } from '../src/game/describe';
import { statusOf } from '../src/board/StackPeek';
import { abandonEntries, crewEntries, hookEntries, limberEntries, porteeGunsIn, pushRefusal } from '../src/game/towing';
import { gunHexOf } from '../src/game/ordnance';

/*
 * Full ASL Gun movement as the app offers it (ASLRB C10.11, C10.12, C10.2, C10.5, C10.51, D5.41): the wheel entries each
 * decision gets, enabled or greyed with the engine's reason, the Covered Arc ring's action, and the log lines. On the towing
 * test bed fixtures.
 */
function load(id: string) {
  const g = newGame(scenarioById('asl-testbed-towing')!, 'towing-view');
  let state = g.state;
  for (const a of fixtureActions(g.engine, state, id)) state = g.engine.submit(state, a).state;
  const log: LoggedEvent[] = [];
  const submit = (s: GameState, a: Record<string, unknown>) => {
    const d = g.engine.currentDecision(s)!;
    const tr = g.engine.submit(s, { ...a, side: d.owner, decisionId: d.id } as Action);
    log.push(...tr.events);
    return tr.state;
  };
  const settle = (s0: GameState) => {
    let s = s0;
    for (let i = 0; i < 12 && g.engine.currentDecision(s)?.owner === 'ru'; i++) s = submit(s, { type: 'defPass' });
    return s;
  };
  const refusal = (s: GameState, a: Omit<Action, 'side' | 'decisionId'>): string | null => {
    const d = g.engine.currentDecision(s)!;
    return g.engine.validate(s, { ...a, side: d.owner, decisionId: d.id } as Action);
  };
  const piece = (s: GameState, def: string, n = 1) => Object.values(s.pieces).filter((p) => p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!;
  return { g, state, submit, settle, refusal, piece, log };
}

describe('Gun movement on the wheel and in the log (ASLRB C10)', () => {
  it('tow-limber: Limber is offered for the INF Gun, the ART and the FlaK, never the QSU PaK; once done, Unlimber is greyed with the reason', () => {
    const { g, state, submit, refusal, piece, log } = load('tow-limber');
    const env = g.engine.env(state);
    const crews = Object.values(state.pieces).filter((p) => p.side === 'ge' && p.defId === 'ge.228c');
    const entries = limberEntries(env, crews, (a) => refusal(state, a));
    expect(entries.map((e) => [e.label, !!e.disabled])).toEqual([
      ['Limber 75* INF Gun', false],
      ['Limber 105 ART Gun', false],
      ['Limber 20L AA Gun', false],
    ]);
    expect(entries.every((e) => !e.label.includes('AT Gun'))).toBe(true);
    const inf = piece(state, 'ge.INF75');
    const e = entries.find((x) => x.ring?.gun === inf.id)!;
    // The current spine keeps the CA; another turns it as it limbers (C10.22).
    expect(e.ring!.action(e.ring!.current)).toEqual({ type: 'gun.limber', gun: inf.id });
    const turned = (e.ring!.current + 1) % 6;
    expect(e.ring!.action(turned)).toEqual({ type: 'gun.limber', gun: inf.id, ca: turned });
    const s = submit(state, e.ring!.action(turned));
    const after = limberEntries(g.engine.env(s), crews.map((c) => s.pieces[c.id]!), (a) => refusal(s, a)).find((x) => x.label.startsWith('Unlimber'))!;
    expect(after.disabled).toBe(true);
    expect(after.hint).toMatch(/C10\.21/);
    const text = describeEvents(g.engine.env(s), log, 'ge').map((l) => l.text);
    expect(text.some((l) => /crew limbers German 75\* INF Gun: neither fires again this Player Turn \(C10\.2\)/.test(l))).toBe(true);
    expect(text.some((l) => /turns 1 hexspine as it is \(un\)limbered/.test(l))).toBe(true);
  });

  it('tow-hook: the stopped Opel offers Hook up and Hook up and load for the INF Gun, the ART it may not tow greyed with the reason; the log names the hook-up', () => {
    const { g, state, submit, settle, refusal, piece, log } = load('tow-hook');
    const opel = piece(state, 'ge.opel', 2);
    const inf = piece(state, 'ge.INF75');
    let s = settle(submit(state, { type: 'vmove.begin', vehicle: opel.id }));
    const entries = hookEntries(g.engine.env(s), s.pieces[opel.id]!, (a) => refusal(s, a));
    expect(entries.map((e) => [e.label, !!e.disabled])).toEqual([
      [expect.stringMatching(/^Hook up 75\* INF Gun$/), false],
      [expect.stringMatching(/^Hook up 75\* INF Gun and load its crew$/), false],
    ]);
    // A Gun the truck may never tow keeps one greyed entry with the reason: the 10.5cm ART's crew set beside it (C10.1).
    const ar = piece(s, 'ge.AR105');
    const arCrew = s.pieces[(ar.loc as { by: string }).by]!;
    const withArt = { ...s, pieces: { ...s.pieces, [arCrew.id]: { ...arCrew, loc: { ...s.pieces[opel.id]!.loc } } } } as GameState;
    const barred = hookEntries(g.engine.env(withArt), withArt.pieces[opel.id]!, (a) => refusal(withArt, a)).filter((e) => e.label.includes('105'));
    expect(barred.map((e) => [e.label, !!e.disabled])).toEqual([['Hook up 105 ART Gun', true]]);
    expect(barred[0]!.hint).toMatch(/^T7 is more than the Gun's M6/);
    const hookLoad = entries[1]!.ring!;
    expect(hookLoad.action(hookLoad.current)).toEqual({ type: 'tow.hook', vehicle: opel.id, gun: inf.id, load: true });
    s = settle(submit(s, hookLoad.action(hookLoad.current)));
    if (moveState(g.engine.env(s))) s = settle(submit(s, { type: 'vmove.end' }));
    const text = describeEvents(g.engine.env(s), log, 'ge').map((l) => l.text);
    expect(text.some((l) => /hooks up German 75\* INF Gun and loads .*; all are TI \(C10\.11\)/.test(l))).toBe(true);
    // Its crew left with it: the Opel now offers Unhook (greyed: it is not taken up) and, next MPh, Abandon.
    expect(abandonEntries(g.engine.env(s), s.pieces[opel.id]!, (a) => refusal(s, a))[0]!.disabled).toBe(true);
  });

  it('D5.1: on the unarmed Opel, Abandon is greyed with the Inherent Driver reason; on the armed SPW 251/1 it is open', () => {
    const { g, state, refusal, piece } = load('tow-hook');
    const env = g.engine.env(state);
    const [opelEntry] = abandonEntries(env, piece(state, 'ge.opel'), (a) => refusal(state, a));
    expect(opelEntry).toMatchObject({ disabled: true });
    expect(opelEntry!.hint).toMatch(/Inherent Driver never leaves it \(ASLRB D5\.1\)/);
    const [spwEntry] = abandonEntries(env, piece(state, 'ge.spw2511'), (a) => refusal(state, a));
    expect(spwEntry!.disabled).toBeFalsy();
  });

  it('tow-portee: the PaK crew is offered Load en portee (front and rear); the log names the loading', () => {
    const { g, state, submit, settle, refusal, piece, log } = load('tow-portee');
    const pak = piece(state, 'ge.AT37L');
    const crew = state.pieces[(pak.loc as { by: string }).by]!;
    const opel = piece(state, 'ge.opel', 1);
    const vs = Object.values(state.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === 'uC5' && p.defId.startsWith('ge.opel'));
    const entries = crewEntries(g.engine.env(state), crew, vs, (a) => refusal(state, a));
    expect(entries.map((e) => [e.label, !!e.disabled])).toEqual([
      [expect.stringMatching(/^Load 37L AT Gun en portee on Opel 6700$/), false],
      [expect.stringMatching(/^Load 37L AT Gun en portee on Opel 6700, facing the rear$/), false],
    ]);
    let s = settle(submit(state, entries[0]!.action!));
    if (moveState(g.engine.env(s))) s = settle(submit(s, { type: 'move.end' }));
    expect(s.pieces[pak.id]!.tags['portee']).toBe(opel.id);
    const text = describeEvents(g.engine.env(s), log, 'ge').map((l) => l.text);
    expect(text.some((l) => /loads German 37L AT Gun en portee onto .*\(C10\.51\)/.test(l))).toBe(true);
  });

  it('a Gun en portee turning with its vehicle is told under the vehicle\'s turn, not under the line before it (C10.53)', () => {
    const { g, state, piece } = load('tow-portee');
    const pak = piece(state, 'ge.AT37L');
    const opel = piece(state, 'ge.opel', 1);
    const ev = (seq: number, type: string, payload: Record<string, unknown>) => ({ seq, type, payload }) as unknown as LoggedEvent;
    const events = [
      ev(1, 'sk3.vehicle.move', { vehicle: opel.id, kind: 'start', mp: 1 }),
      ev(2, 'sk2.gun.ca', { gun: pak.id, from: 0, to: 1, spines: 1, reason: 'vehicle' }),
      ev(3, 'sk3.vehicle.move', { vehicle: opel.id, kind: 'turn', mp: 1, spines: 1 }),
    ];
    const text = describeEvents(g.engine.env(state), events, 'ge').map((l) => l.text);
    const turn = text.findIndex((l) => /turns/.test(l) && !/with its vehicle/.test(l));
    const gun = text.findIndex((l) => /with its vehicle \(en portee\)/.test(l));
    expect(turn).toBeGreaterThan(0);
    expect(gun).toBe(turn + 1);
  });

  it('Portee Fire: the PaK its Passenger crew holds in the truck is offered in the truck\'s hex, and its shots start there (C10.54)', () => {
    const { g, state, piece } = load('tow-portee');
    const pak = piece(state, 'ge.AT37L');
    const crew = state.pieces[(pak.loc as { by: string }).by]!;
    const opel = piece(state, 'ge.opel', 1);
    const hex = (opel.loc as { hex: string }).hex;
    // Before loading the PaK is a Gun on the ground: nothing en portee.
    expect(porteeGunsIn(g.engine.env(state), hex, 'ge')).toEqual([]);
    // The crew aboard the Opel, holding its porteed PaK, as after loading and boarding (C10.51, C10.54).
    const s = {
      ...state,
      pieces: {
        ...state.pieces,
        [crew.id]: { ...crew, loc: { kind: 'aboard', by: opel.id } },
        [pak.id]: { ...pak, tags: { ...pak.tags, portee: opel.id } },
      },
    } as GameState;
    const env = g.engine.env(s);
    expect(porteeGunsIn(env, hex, 'ge').map((p) => p.id)).toEqual([pak.id]);
    expect(porteeGunsIn(env, hex, 'ru')).toEqual([]);
    expect(gunHexOf(env, pak.id)).toBe(hex);
  });

  it('tow-smc: five SMC push the PaK after placing Low Ammo on it; the log says so and itemises every DRM (C10.3, C10.111)', () => {
    const { g, state, submit, settle, refusal, piece, log } = load('tow-smc');
    const pak = piece(state, 'ge.AT37L');
    const leaders = Object.values(state.pieces).filter((p) => p.side === 'ge' && (p.defId === 'ge.L91' || p.defId === 'ge.L80')).map((p) => p.id);
    expect(refusal(state, { type: 'move.start', units: leaders.slice(0, 4), manhandle: pak.id })).toMatch(/five SMC/);
    let s = submit(state, { type: 'move.start', units: leaders, manhandle: pak.id });
    s = settle(submit(s, { type: 'move.manhandle', to: 'uB4', lowAmmo: true }));
    const lines = describeEvents(g.engine.env(s), log, 'ge');
    expect(lines.some((l) => /Low Ammo counter is placed on it before it is pushed/.test(l.text))).toBe(true);
    const push = lines.find((l) => /manhandled toward/.test(l.text))!;
    expect(push.detail).toMatch(/-2 Low Ammo counter on the Gun/);
    expect(push.detail).toMatch(/\+2 MF/);
  });

  it('tow-smc: the five SMC who pushed the PaK beside the Opel, TI from pushing, are offered Hook up as its crew (C10.31, C10.111)', () => {
    const { g, state, submit, settle, refusal, piece } = load('tow-smc');
    const pak = piece(state, 'ge.AT37L');
    const opel = piece(state, 'ge.opel', 1);
    const leaders = Object.values(state.pieces).filter((p) => p.side === 'ge' && (p.defId === 'ge.L91' || p.defId === 'ge.L80')).map((p) => p.id).sort();
    let s = submit(state, { type: 'move.start', units: leaders, manhandle: pak.id });
    s = settle(submit(s, { type: 'move.manhandle', to: (s.pieces[opel.id]!.loc as { hex: string }).hex }));
    if (moveState(g.engine.env(s))) s = settle(submit(s, { type: 'move.end' }));
    expect(s.pieces[pak.id]!.tags['pushOn']).toBe(true);
    for (const id of leaders) expect(s.pieces[id]!.tags['ti'], id).toBe(true);
    s = settle(submit(s, { type: 'vmove.begin', vehicle: opel.id }));
    const entries = hookEntries(g.engine.env(s), s.pieces[opel.id]!, (a) => refusal(s, a)).filter((e) => e.label.startsWith('Hook up 37L'));
    expect(entries.length).toBeGreaterThan(0);
    expect(entries[0]!.disabled, entries[0]!.hint).toBeFalsy();
    expect(entries[0]!.label).toMatch(/with 8-0 leader, 8-0 leader, 8-0 leader, 8-0 leader/);
    const ring = entries[0]!.ring!;
    s = settle(submit(s, ring.action(ring.current)));
    expect(s.pieces[pak.id]!.tags['inTow']).toBe(true);
  });
  it('a push refused names the push\'s reason: the large 10.5cm ART is never pushed into a building (B23.423); the INF Gun may be', () => {
    const { g, state, submit, refusal, piece } = load('tow-hook');
    // The limbered ART and its crew beside the D7 wooden building.
    const ar = piece(state, 'ge.AR105');
    const crew = state.pieces[(ar.loc as { by: string }).by]!;
    const s0 = { ...state, pieces: { ...state.pieces, [crew.id]: { ...crew, loc: { kind: 'hex', hex: 'uD6' } } } } as GameState;
    const s = submit(s0, { type: 'move.start', units: [crew.id], manhandle: ar.id });
    const ms = moveState(g.engine.env(s));
    expect(pushRefusal(ms, 'uD7', (a) => refusal(s, a))).toMatch(/B23\.423/);
    expect(pushRefusal(ms, 'uC6', (a) => refusal(s, a))).toBeNull();
    // Not pushing: no push reason (the plain step's applies).
    expect(pushRefusal(moveState(g.engine.env(state)), 'uD7', (a) => refusal(state, a))).toBeUndefined();
    const inf = piece(state, 'ge.INF75');
    const infCrew = state.pieces[(inf.loc as { by: string }).by]!;
    const t0 = { ...state, pieces: { ...state.pieces, [infCrew.id]: { ...infCrew, loc: { kind: 'hex', hex: 'uD6' } } } } as GameState;
    const t = submit(t0, { type: 'move.start', units: [infCrew.id], manhandle: inf.id });
    expect(pushRefusal(moveState(g.engine.env(t)), 'uD7', (a) => refusal(t, a))).toBeNull();
  });
  it('tow-smc: the Manhandling DR\'s card names the hex pushed into, not the Gun\'s new hex twice (C10.3)', () => {
    const { g, state, submit, settle, piece, log } = load('tow-smc');
    const pak = piece(state, 'ge.AT37L');
    const leaders = Object.values(state.pieces).filter((p) => p.side === 'ge' && (p.defId === 'ge.L91' || p.defId === 'ge.L80')).map((p) => p.id);
    let s = submit(state, { type: 'move.start', units: leaders, manhandle: pak.id });
    s = settle(submit(s, { type: 'move.manhandle', to: 'uB4', lowAmmo: true }));
    const roll = log.find((e) => e.type === 'dice.rolled' && /^Manhandle /.test(String((e.payload as { label?: string }).label)))!;
    expect(rollLabel(g.engine.env(s), String((roll.payload as { label: string }).label))).toBe('Manhandle German 37L AT Gun into B4');
  });

  it('tow-smc: once its pushers place a Low Ammo counter on the PaK, its stack card shows it (C10.3, D3.71)', () => {
    const { g, state, submit, settle, piece } = load('tow-smc');
    const pak = piece(state, 'ge.AT37L');
    const leaders = Object.values(state.pieces).filter((p) => p.side === 'ge' && (p.defId === 'ge.L91' || p.defId === 'ge.L80')).map((p) => p.id);
    expect(statusOf(g.engine.env(state), pak).some((x) => x.label === 'Low Ammo')).toBe(false);
    let s = submit(state, { type: 'move.start', units: leaders, manhandle: pak.id });
    s = settle(submit(s, { type: 'move.manhandle', to: 'uB4', lowAmmo: true }));
    expect(statusOf(g.engine.env(s), s.pieces[pak.id]!)).toContainEqual({ label: 'Low Ammo', marker: 'LowAmmo' });
  });

  it('five SMC as a crew: the log lines say they (un)limber and take the Gun, in the plural (C10.111)', () => {
    const { g, state, piece } = load('tow-smc');
    const env = g.engine.env(state);
    const pak = piece(state, 'ge.AT37L');
    const opel = piece(state, 'ge.opel', 1);
    const [l91, ...l80] = Object.values(state.pieces).filter((p) => p.side === 'ge' && (p.defId === 'ge.L91' || p.defId === 'ge.L80')).sort((a, b) => (a.defId < b.defId ? 1 : -1)).map((p) => p.id);
    const crew = piece(state, 'ge.228c').id;
    const lines = describeEvents(env, [
      { seq: 1, type: 'asl.tow', payload: { vehicle: opel.id, gun: pak.id, crew: l91, smc: l80, hook: false, ok: true } },
      { seq: 2, type: 'asl.tow', payload: { vehicle: opel.id, gun: pak.id, crew, hook: false, ok: true } },
      { seq: 3, type: 'asl.gun.limber', payload: { gun: pak.id, unit: l91, smc: l80, limbered: true } },
      { seq: 4, type: 'asl.tow', payload: { vehicle: opel.id, gun: pak.id, crew: l91, smc: l80, hook: true, ok: false } },
    ], 'ge').map((l) => l.text);
    expect(lines[0]).toMatch(/German 9-1 leader \(\w+\), German 8-0 leader, German 8-0 leader, German 8-0 leader, German 8-0 leader take it \(C10\.12, C10\.111\)$/);
    expect(lines[1]).toMatch(/German 2-2-8 crew takes it \(C10\.12\)$/);
    expect(lines[2]).toMatch(/8-0 leader limber German 37L AT Gun: neither the Gun nor they fire again/);
    expect(lines[3]).toMatch(/are no longer all unpinned and in Good Order/);
  });
});
