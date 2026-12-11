// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act as reactAct, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule } from '@asl/rules';
import { sk1CoreModules } from '../../../packages/rules/src/sk1';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { usePresentation } from '../src/game/presentation';
import { useGameFx, type DiceToast, type GameFx } from '../src/fx/useGameFx';

const played: string[] = [];
vi.mock('../src/audio/engine', () => ({ playSfx: (name: string) => played.push(name) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/*
 * The dice toasts of a MOL or FT attack on an AFV (ASLRB A22.612, A22.34, A22.6111, A22.32): the To Kill on the attack's own
 * toast, worded by its result, once; the other units' Morale Checks on their own toasts; the coloured dr on the attack's toast;
 * the FT heard; a Long Range FT through an obstructed LOS told as the board tells it, with the FT's removal.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const MOL_SSR = { module: 'molotov', params: { side: 'ru' }, text: 'MOL capability (A22.6)' };

let seen: GameFx | null = null;
function Screen({ engine, state, log }: { engine: Engine; state: GameState; log: LoggedEvent[] }) {
  const present = usePresentation(engine, state, log, false, 0);
  seen = useGameFx(engine.env(state), log, engine.currentDecision(present.state), 'full', 'ru', present, 0);
  return null;
}
let root: Root | null = null;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] });
  root = createRoot(document.createElement('div'));
  played.length = 0;
});
afterEach(() => {
  reactAct(() => root?.unmount());
  root = null;
  seen = null;
  vi.useRealTimers();
});

/** `action` played and shown to the Russian seat: the toasts it made, oldest first. */
function play(o: { pieces: PieceSpec[]; dice: number[]; terrain?: Record<string, unknown>; first?: string }, action: Record<string, unknown>, extra: LoggedEvent[] = []): { toasts: DiceToast[]; events: LoggedEvent[] } {
  const { engine, state } = makeEngine({ pieces: o.pieces, terrain: (o.terrain ?? {}) as never, scenario: { ...RU_VS_GE, firstSide: o.first ?? 'ru', ssr: [MOL_SSR] as never }, modules: ASL, startPhase: 'PFPh', dice: [...o.dice, ...Array(40).fill(4)] });
  const created = engine.createGame({ scenarioId: 'test', sides: state.sides, attacker: state.attacker, seed: 'test' });
  reactAct(() => root!.render(createElement(Screen, { engine, state, log: created.events })));
  const t = action['type'] ? act(engine, state, action as never) : { state, events: [] as LoggedEvent[] };
  const events = [...(t.events as LoggedEvent[]), ...extra.map((e, i) => ({ ...e, seq: created.events.length + t.events.length + i + 1 }))];
  reactAct(() => root!.render(createElement(Screen, { engine, state: t.state, log: [...created.events, ...events] })));
  reactAct(() => vi.advanceTimersByTime(30000));
  return { toasts: seen!.history, events };
}
const pz = (tags: PieceSpec['tags'] = {}, def = 'ge.pzivf2'): PieceSpec => ({ id: 'pz', def, side: 'ge', hex: 'yM6', tags: { vca: 0, ca: 0, ...tags } });
const sq: PieceSpec = { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM7' };
const throwAt = { type: 'fire', decl: { units: ['r'], sw: [], target: 'yM6', mol: 'r', vsVehicle: 'pz' } };

describe('the MOL To Kill toast (ASLRB A22.612)', () => {
  it('a DR equal to the Final TK# (7, from the rear): ELIMINATED, said once', () => {
    const { toasts } = play({ pieces: [sq, pz()], dice: [1, 4, 3] }, throwAt);
    const tk = toasts.find((t) => /To Kill/.test(t.label))!;
    expect(tk.label).toMatch(/^MOL To Kill: (hull|turret) rear$/);
    expect(tk.results.filter((r) => /ELIMINATED|DESTROYED|BURNING/.test(r))).toEqual([expect.stringMatching(/: ELIMINATED$/)]);
    expect(tk.units.every((u) => !u.outcome)).toBe(true);
  });

  it('below it, on doubles, at a lone AFV: a BURNING WRECK; no IFT attack, so no column and no Cowering', () => {
    const { toasts, events } = play({ pieces: [sq, pz()], dice: [1, 3, 3] }, throwAt);
    const tk = toasts.find((t) => /To Kill/.test(t.label))!;
    expect(tk.results).toEqual([expect.stringMatching(/: BURNING WRECK$/)]);
    expect(tk.detail).toMatch(/^MOL TK 6/);
    expect(events.some((e) => e.type === 'asl.mol.noIft')).toBe(true);
    expect(events.find((e) => e.type === 'sk1.fire.attack')!.payload).toMatchObject({ cowered: false });
    expect(events.some((e) => e.type === 'asl.cower.marked')).toBe(false);
  });

  it('with a squad beside the AFV: its Morale Check on its own toast, the To Kill and the coloured 1 on the attack\'s', () => {
    const { toasts } = play({ pieces: [sq, pz({}, 'ge.psw2341'), { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM6' }], dice: [1, 2, 1, 6, 5] }, throwAt);
    const attack = toasts.find((t) => /To Kill/.test(t.label))!;
    expect(attack.dice).toEqual([2, 1]);
    // DR 3 below its Final TK#: a burning wreck.
    expect(attack.results.some((r) => /BURNING WRECK$/.test(r))).toBe(true);
    expect(attack.results.some((r) => /^coloured 1: /.test(r))).toBe(true);
    expect(attack.ringColored).toMatch(/^coloured dr 1/);
    // The squad's K/2 is on the attack's toast as its IFT result; its MC is a toast of its own, with nothing of the AFV's.
    expect(attack.results.some((r) => /4.?-6-7: K\/2/.test(r))).toBe(true);
    const mc = toasts.find((t) => /MC/.test(t.label))!;
    expect(mc).toBeDefined();
    expect(mc.results.some((r) => /To Kill|WRECK|ELIMINATED|coloured/.test(r))).toBe(false);
    expect(mc.label).not.toMatch(/To Kill/);
  });
});

describe('a FT at an AFV and at Long Range (ASLRB A22.34, A22.32, A22.5)', () => {
  it('its To Kill attack is heard as a FT', () => {
    const pieces: PieceSpec[] = [{ id: 's', def: 'ge.467', side: 'ge', hex: 'yM7' }, { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 's' }, { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'yM6', tags: { vca: 0, ca: 0 } }];
    play({ pieces, dice: [5, 4], first: 'ge' }, { type: 'fire', decl: { units: [], sw: ['ft'], target: 'yM6', vsVehicle: 't' } });
    expect(played).toContain('fire.ft');
  });

  it('through an obstructed LOS at Long Range: the toast says so, not "(no LOS)", and that the FT was removed', () => {
    const pieces: PieceSpec[] = [{ id: 's', def: 'ge.467', side: 'ge', hex: 'yM8' }, { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 's' }, { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM6' }];
    const extra = [
      { seq: 0, type: 'dice.rolled', payload: { label: 'Fire attack on yM6 (no LOS)', dice: [6, 6] } },
      { seq: 0, type: 'sk1.fire.noLos', payload: { attack: { mode: 'prep', target: 'yM6', parts: ['ft'] }, from: ['yM8'], blockedBy: ['obstructed'], dr: [6, 6], cowered: false, obstructed: true } },
      { seq: 0, type: 'piece.eliminated', payload: { id: 'ft', reason: 'SW removed (breakdown)' } },
    ] as LoggedEvent[];
    const { toasts } = play({ pieces, dice: [], first: 'ge' }, {}, extra);
    const t = toasts[toasts.length - 1]!;
    expect(t.label).toBe('Fire attack on M6: LOS obstructed: no FT Long Range');
    expect(t.label).not.toMatch(/no LOS/i);
    expect(t.results.join(' ')).toMatch(/FT removed \(breakdown/);
  });
});

describe('the Thrown DC To Kill toast (ASLRB A23.5, C7.346)', () => {
  it('a Position DR ≤ 5: "To Kill: Aerial AF", the Aerial AF in the detail, and DESTROYED said once', () => {
    const pieces: PieceSpec[] = [{ id: 'g', def: 'ge.467', side: 'ge', hex: 'yM7' }, { id: 'd', def: 'ge.DC', side: 'ge', heldBy: 'g' }, { id: 't', def: 'ru.T34M41', side: 'ru', hex: 'yM6', tags: { vca: 0, ca: 0 } }];
    const { toasts, events } = play({ pieces, dice: [1, 1, 1, 1], first: 'ge' }, { type: 'fire', decl: { units: [], sw: ['d'], target: 'yM6', dcThrow: 'g', vsVehicle: 't' } });
    expect(events.find((e) => e.type === 'sk3.dcPlacement')!.payload).toMatchObject({ result: 'armor', aerialAf: expect.any(Number) });
    const tk = toasts.find((t) => /To Kill/.test(t.label))!;
    expect(tk.label).toBe('To Kill: Aerial AF');
    expect(tk.detail).toMatch(/− Aerial AF \d/);
    expect(tk.results.filter((r) => /DESTROYED/.test(r))).toEqual(['DESTROYED']);
    expect(tk.units.every((u) => !u.outcome)).toBe(true);
  });
});
