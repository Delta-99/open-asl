import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * A non-burning wreck "may be attacked by either side, treating the wreck as if it were still the original vehicle" (ASLRB
 * D10.1): a FT, a MOL and a DC (Thrown or Placed, with no PAATC) may predesignate it, and an IFT attack on its Location attacks
 * it as the vehicle it was. Being eliminated already, the only effect it can suffer is to burn (C7.6, C7.344, A22.612, C1.55,
 * A7.308). The Starter Kit names an enemy AFV only (SK4 4.2, 4.3).
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const MOL_SSR = { module: 'molotov', params: { side: 'ru' }, text: 'MOL capability (A22.6)' };
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** A T-34 wreck facing hexspine 0 in yM6: from yM7 its rear. */
const t34Wreck = (tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'yM6', tags: { vca: 0, ca: 0, wreck: true, ...tags } });
const pzWreck = (): PieceSpec => ({ id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'yM6', tags: { vca: 0, ca: 0, wreck: true } });
const geSq = (id = 'sq', hex = 'yM7'): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex });
const ruSq = (id = 'r', hex = 'yM7'): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex });
const game = (o: { pieces: PieceSpec[]; dice?: number[]; modules?: RuleModule[]; phase?: string; first?: string; ssr?: unknown[] }) =>
  makeEngine({
    pieces: o.pieces,
    scenario: { ...RU_VS_GE, firstSide: o.first ?? 'ge', ssr: (o.ssr ?? []) as never },
    modules: o.modules ?? ASL,
    startPhase: o.phase ?? 'PFPh',
    dice: [...(o.dice ?? []), ...Array(200).fill(4)],
  });
const illegal = (engine: Engine, s: GameState, decl: Record<string, unknown>, side = 'ge') => engine.env(s).query('fire.illegal', { decl: { units: [], sw: [], target: 'yM6', ...decl } as never, mode: 'prep', side }, null);
const fire = (engine: Engine, s: GameState, decl: Record<string, unknown>) => act(engine, s, { type: 'fire', decl: { units: [], sw: [], target: 'yM6', ...decl } });
const legalFire = (engine: Engine, s: GameState) => {
  const d = engine.currentDecision(s)!;
  return engine.legalActions(s, d.owner).filter((a) => a.type === 'fire').map((a) => (a as unknown as { decl: Record<string, unknown> }).decl);
};
const validate = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { ...a, side: d.owner, decisionId: d.id } as never);
};
const passDff = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
/** Play on until `side`'s Player Turn reaches `phase`, passing, ending phases and declaring no CC. */
function playUntil(engine: Engine, s: GameState, side: string, phase: string): GameState {
  for (let i = 0; i < 400 && !(s.attacker === side && s.phase === phase); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'cc.declare' && (x['attacks'] as unknown[]).length === 0) ?? legal[0]!;
    s = act(engine, s, a as Omit<Action, 'decisionId' | 'side'>).state;
  }
  return s;
}

describe('D10.1: a FT predesignating a wreck', () => {
  const pieces = (wreck = t34Wreck()) => [geSq(), { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'sq' } as PieceSpec, wreck, ruSq('far', 'yM2')];

  it('is legal and offered where no enemy unit is; the Starter Kit names no wreck; a burning wreck is no target', () => {
    const { engine, state } = game({ pieces: pieces() });
    expect(illegal(engine, state, { sw: ['ft'], vsVehicle: 'w' })).toBeNull();
    expect(legalFire(engine, state)).toContainEqual(expect.objectContaining({ sw: ['ft'], target: 'yM6', vsVehicle: 'w' }));
    const sk = game({ pieces: pieces(), modules: SK });
    expect(illegal(sk.engine, sk.state, { sw: ['ft'], vsVehicle: 'w' })).toBe('The predesignated vehicle is not in the target hex');
    const burning = game({ pieces: pieces(t34Wreck({ burning: true })) });
    expect(illegal(burning.engine, burning.state, { sw: ['ft'], vsVehicle: 'w' })).toBe('The predesignated vehicle is not in the target hex');
  });

  it('a kill below the Final TK# sets it burning (C7.344, C7.6); one above it does nothing', () => {
    const { engine, state } = game({ pieces: pieces(), dice: [1, 2] });
    const r = fire(engine, state, { sw: ['ft'], vsVehicle: 'w' });
    const tk = ev(r, 'sk3.toKill')[0]!;
    expect(tk).toMatchObject({ weapon: 'ft', target: 'w', ammo: 'FT', result: 'kill', facing: 'rear' });
    expect(r.state.pieces['w']!.tags['burning']).toBe(true);
    expect(ev(r, 'asl.wreck.burning')[0]).toMatchObject({ vehicle: 'w', rule: 'ft' });
    const miss = game({ pieces: pieces(), dice: [5, 6] });
    const r2 = fire(miss.engine, miss.state, { sw: ['ft'], vsVehicle: 'w' });
    expect(ev(r2, 'sk3.toKill')[0]).toMatchObject({ target: 'w', result: 'none' });
    expect(r2.state.pieces['w']!.tags['burning']).toBeUndefined();
  });

  it('an Original 2 burns it whatever the DRM; the next Player Turn it still burns and the squad fires again', () => {
    const { engine, state } = game({ pieces: pieces(), dice: [1, 1] });
    const r = fire(engine, state, { sw: ['ft'], vsVehicle: 'w' });
    expect(ev(r, 'asl.wreck.burning')[0]).toMatchObject({ vehicle: 'w', rule: 'ftOriginal2' });
    let s = playUntil(engine, r.state, 'ru', 'PFPh');
    s = playUntil(engine, s, 'ge', 'PFPh');
    expect(s.pieces['w']!.tags['burning']).toBe(true);
    expect(s.pieces['ft']!.tags['fire']).toBeUndefined();
    expect(s.pieces['sq']!.tags['fire']).toBeUndefined();
    // Burning now, the wreck is no target any more; the squad may still fire at the Russians in its LOS.
    expect(illegal(engine, s, { sw: ['ft'], vsVehicle: 'w' })).not.toBeNull();
  });
});

describe('D10.1: a DC at a wreck', () => {
  it('a Thrown DC predesignates it (A23.5): the Position DR reads it as immobile; a TK DR ≤ half the Final TK# burns it', () => {
    const pieces: PieceSpec[] = [geSq(), { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 'sq' }, t34Wreck(), ruSq('far', 'yM2')];
    // Position 2+2, +2 Thrown, -1 rear, -2 immobile: the armor; TK DR 1+1.
    const { engine, state } = game({ pieces, dice: [2, 2, 1, 1] });
    const decl = { sw: ['dc'], dcThrow: 'sq', vsVehicle: 'w' };
    expect(illegal(engine, state, decl)).toBeNull();
    expect(legalFire(engine, state)).toContainEqual(expect.objectContaining(decl));
    const r = fire(engine, state, decl);
    expect(ev(r, 'sk3.dcPlacement')[0]).toMatchObject({ vehicle: 'w', result: 'armor', thrown: true });
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ target: 'w', ammo: 'DC', result: 'kill' });
    expect(r.state.pieces['w']!.tags['burning']).toBe(true);
    expect(r.state.pieces['dc']!.loc.kind).toBe('eliminated');
  });

  it('a Placed DC names it with no PAATC (A23.3: no enemy AFV occupies the Location), detonates in the AFPh and burns it; the Starter Kit refuses', () => {
    const pieces: PieceSpec[] = [geSq('sq', 'yM7'), { id: 'dc', def: 'ge.DC', side: 'ge', heldBy: 'sq' }, t34Wreck(), ruSq('far', 'yM2')];
    // No PAATC DR is made. AFPh: Position 2+2 -1 rear -2 immobile, TK DR 1+1.
    const { engine, state } = game({ pieces, phase: 'MPh', dice: [2, 2, 1, 1] });
    let s = passDff(engine, act(engine, state, { type: 'move.start', units: ['sq'], doubleTime: false, assault: false }).state);
    expect(validate(engine, s, { type: 'move.placeDc', dc: 'dc', target: 'yM6', vehicle: 'w' })).toBeNull();
    const r = act(engine, s, { type: 'move.placeDc', dc: 'dc', target: 'yM6', vehicle: 'w' });
    expect(ev(r, 'sk3.paatc')).toEqual([]);
    s = passDff(engine, r.state);
    expect(s.pieces['dc']!.tags).toMatchObject({ dcPlaced: true, dcVehicle: 'w' });
    s = passDff(engine, act(engine, s, { type: 'move.end' }).state);
    s = playUntil(engine, s, 'ge', 'DFPh');
    const r2 = act(engine, s, { type: 'endPhase' });
    expect(ev(r2, 'sk3.dcPlacement')[0]).toMatchObject({ dc: 'dc', vehicle: 'w', result: 'armor' });
    expect(ev(r2, 'sk3.toKill')[0]).toMatchObject({ target: 'w', ammo: 'DC', result: 'kill' });
    expect(r2.state.pieces['w']!.tags['burning']).toBe(true);
    // The next Player Turn the squad moves freely.
    const next = playUntil(engine, r2.state, 'ge', 'MPh');
    expect(next.pieces['sq']!.tags['pinned']).toBeUndefined();
    expect(validate(engine, next, { type: 'move.start', units: ['sq'], doubleTime: false, assault: false })).toBeNull();

    const sk = game({ pieces, phase: 'MPh', modules: SK });
    const s2 = passDff(sk.engine, act(sk.engine, sk.state, { type: 'move.start', units: ['sq'], doubleTime: false, assault: false }).state);
    expect(validate(sk.engine, s2, { type: 'move.placeDc', dc: 'dc', target: 'yM6', vehicle: 'w' })).toBe('The predesignated AFV is not in the target hex');
  });
});

describe('D10.1: a MOL at a wreck (A22.612)', () => {
  it('a Russian MOL attack names the German wreck; a To Kill DR below the Final TK# burns it', () => {
    // MOL Check dr 3; the attack DR 1+2 (the colored 2 is no negation): TK 6 +1 rear.
    const { engine, state } = game({ pieces: [ruSq('r', 'yM7'), pzWreck(), geSq('far', 'yM2')], first: 'ru', ssr: [MOL_SSR], dice: [3, 1, 2] });
    const decl = { units: ['r'], mol: 'r', vsVehicle: 'w' };
    expect(illegal(engine, state, decl, 'ru')).toBeNull();
    expect(legalFire(engine, state)).toContainEqual(expect.objectContaining(decl));
    const r = fire(engine, state, decl);
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ target: 'w', ammo: 'MOL', result: 'kill' });
    expect(r.state.pieces['w']!.tags['burning']).toBe(true);
    expect(ev(r, 'asl.wreck.burning')[0]).toMatchObject({ vehicle: 'w', rule: 'mol' });
  });
});

describe('D10.1: an IFT attack on a wreck\'s Location', () => {
  const truckWreck: PieceSpec = { id: 'tw', def: 'ge.truck', side: 'ge', hex: 'yM6', tags: { vca: 0, wreck: true } };

  it('an unarmored wreck is attacked on the ★ Vehicle line: a Final DR ≤ half the Kill Number burns it; its Location is offered', () => {
    const { engine, state } = game({ pieces: [ruSq('r', 'yM7'), truckWreck, geSq('far', 'yM2')], first: 'ru', dice: [1, 1] });
    expect(legalFire(engine, state)).toContainEqual(expect.objectContaining({ units: ['r'], target: 'yM6' }));
    const r = fire(engine, state, { units: ['r'] });
    const hit = ev(r, 'asl.wreck.iftAttacked')[0]!;
    expect(hit).toMatchObject({ wreck: 'tw', line: 'vehicle', dr: 2, burning: true });
    expect(r.state.pieces['tw']!.tags['burning']).toBe(true);
    const miss = game({ pieces: [ruSq('r', 'yM7'), truckWreck, geSq('far', 'yM2')], first: 'ru', dice: [6, 5] });
    const r2 = fire(miss.engine, miss.state, { units: ['r'] });
    expect(ev(r2, 'asl.wreck.iftAttacked')[0]).toMatchObject({ wreck: 'tw', burning: false });
    expect(r2.state.pieces['tw']!.tags['burning']).toBeUndefined();
  });

  it('Small Arms fire has no effect on an armored wreck (no crew is exposed in it)', () => {
    const { engine, state } = game({ pieces: [ruSq('r', 'yM7'), pzWreck(), geSq('g', 'yM6'), geSq('far', 'yM2')], first: 'ru', dice: [1, 1] });
    const r = fire(engine, state, { units: ['r'] });
    expect(ev(r, 'asl.wreck.iftAttacked')).toEqual([]);
    expect(r.state.pieces['w']!.tags['burning']).toBeUndefined();
  });

  it('the Starter Kit attacks no wreck', () => {
    const { engine, state } = game({ pieces: [ruSq('r', 'yM7'), truckWreck, geSq('g', 'yM6'), geSq('far', 'yM2')], first: 'ru', modules: SK, dice: [1, 1] });
    const r = fire(engine, state, { units: ['r'] });
    expect(ev(r, 'asl.wreck.iftAttacked')).toEqual([]);
    expect(r.state.pieces['tw']!.tags['burning']).toBeUndefined();
  });
});
