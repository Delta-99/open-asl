import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import type { CounterDef, VehicleDef } from '../../src';
import { aslCoreModules, isCaptured, isWeaponDisabled, moveState, piecesModule, redactState, removalIllegal, removablesOf, RESTORED_REASON, turnModule, vehicleMgDefs } from '../../src';
import { vehicleVpParts } from '../../src/asl/victory';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * SW Removal (ASLRB D6.631) and Carrier HS (D6.82, D6.83, A26.213).
 * - An SPW 251/1 (German Note 58's sibling: a 3 FP AAMG Removable as a LMG, Q&A to D6.631), its crew abandoning with it;
 *   the crew re-entering with it next turn puts it back and lifts the Disabled counter.
 * - An SPW 251/sMG: its AAMG Removable as a dm HMG by a Passenger as part of the unloading cost (German Note 58).
 * - A Carrier A: its crew is a 2-4-7 HS, a Carrier HS: two recombine with no leader, the squad Deploys to mount its Carrier
 *   with no NTC, and one re-enters as the Carrier's own crew; its quick dismount (D6.83) is an unload that Removes nothing.
 */
const SPW: VehicleDef = {
  id: 'ge.spw2511', nationality: 'ge', name: 'SPW 251/1', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 7, mp: 16, groundPressure: 'normal',
  af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'small', mg: { aamg: 3 }, maMg: { mg: 'aamg', rof: 1 }, cs: 5, openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0,
  removable: [{ weapon: 'AAMG', sw: 'LMG' }],
};
const SMG: VehicleDef = { ...SPW, id: 'ge.spw251mg', name: 'SPW 251/sMG', mg: { cmg: 2, aamg: 7 }, maMg: undefined, removable: [{ weapon: 'CMG', sw: 'LMG' }, { weapon: 'AAMG', sw: 'HMG', dm: true, passenger: true }] };
const NONE: VehicleDef = { ...SPW, id: 'ge.spwNone', name: 'SPW without a Vehicle Note', removable: undefined };
const CARRIER_A: VehicleDef = {
  id: 'br.carra', nationality: 'br', name: 'Carrier A', kind: 'vehicle', tracked: true, pp: 4, tow: 10, mp: 16, groundPressure: 'low', af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } },
  turret: 'NT', targetSize: 'verySmall', mg: { bmg: 2 }, cs: 3, alwaysCe: true, vehicleClass: 'APC', openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0, removable: [{ weapon: 'BMG', sw: 'LMG' }],
};
const sq = (id: string, nat: string, kind: 'squad' | 'hs' | 'crew', fp: number, morale: number, extra: object = {}) => ({ id, nationality: nat, kind, quality: '1', fp, range: 4, morale, brokenMorale: morale, selfRally: false, assaultFire: false, smoke: 0, elrExempt: kind === 'crew', ...extra }) as unknown as CounterDef;
const CREWS = [
  sq('ge.128c', 'ge', 'crew', 1, 8),
  sq('br.127c', 'br', 'crew', 1, 7),
  sq('br.247h', 'br', 'hs', 2, 7),
  sq('br.447', 'br', 'squad', 4, 7, { reducesTo: 'br.247h' }),
];
const SW = [
  { id: 'ge.HMG', nationality: 'ge', kind: 'sw', type: 'HMG', fp: 7, range: 16, pp: 5, rof: 3, repair: 2, removeOnRepair6: true, dm: true },
  { id: 'br.LMG', nationality: 'br', kind: 'sw', type: 'LMG', fp: 2, range: 6, pp: 1, rof: 1, repair: 1, removeOnRepair6: true },
] as unknown as CounterDef[];
const counters: Record<string, CounterDef> = Object.fromEntries([SPW, SMG, NONE, CARRIER_A, ...CREWS, ...SW, ...vehicleMgDefs(SPW), ...vehicleMgDefs(SMG), ...vehicleMgDefs(NONE), ...vehicleMgDefs(CARRIER_A)].map((d) => [d.id, d]));

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SIDES = (first: string) => ({ firstSide: first, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'br', name: 'British', nationality: 'br', elr: 3 }] });
const game = (pieces: PieceSpec[], first = 'ge') => makeEngine({ pieces, scenario: SIDES(first) as never, modules: ASL, counters, startPhase: 'MPh', dice: Array(400).fill(3) });
const play = (engine: Engine, s: GameState, ...as: Record<string, unknown>[]) => as.reduce((t, a) => act(engine, t, a as never).state, s);
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as never);
};
const legal = (engine: Engine, s: GameState, type: string) => engine.legalActions(s, engine.currentDecision(s)!.owner).filter((a) => a.type === type) as unknown as Record<string, unknown>[];
const onMap = (s: GameState, defId: string) => Object.values(s.pieces).filter((p) => p.defId === defId && p.loc.kind !== 'eliminated');
const endMove = (engine: Engine, s0: GameState) => {
  let s = s0;
  for (let i = 0; i < 12; i++) {
    const d = engine.currentDecision(s)!;
    if (d.owner !== s.attacker) s = play(engine, s, { type: 'defPass' });
    else if (moveState(engine.env(s))) s = play(engine, s, { type: legal(engine, s, 'vmove.end').length ? 'vmove.end' : 'move.end' });
    else break;
  }
  return s;
};
const foe: PieceSpec = { id: 'x', def: 'br.447', side: 'br', hex: 'yA1' };
const spw = (def = 'ge.spw2511', tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'v', def, side: 'ge', hex: 'yM5', tags: { vca: 0, ca: 0, ce: true, ...tags } });

describe('D6.631: an abandoning crew Removes its halftrack\'s MG', () => {
  it('a halftrack its side fields uncaptured though built by another nation (Lend-Lease) is of its crew\'s nationality: its crew Removes the MG', () => {
    const { engine, state } = game([{ id: 'v', def: 'ge.spw2511', side: 'br', hex: 'yM5', tags: { vca: 0, ca: 0, ce: true } }, { id: 'x', def: 'br.447', side: 'ge', hex: 'yA1' }], 'br');
    expect(check(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['AAMG'] })).toBeNull();
    const s = play(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['AAMG'] });
    const crew = onMap(s, 'br.127c')[0]!;
    expect(onMap(s, 'ge.LMG')[0]!.loc).toEqual({ kind: 'held', by: crew.id });
  });
  it('the SPW 251/1\'s AAMG becomes the crew\'s LMG and is Disabled on the halftrack; the Abandon options offer it', () => {
    const { engine, state } = game([spw(), foe]);
    expect(removablesOf(engine.env(state), state.pieces['v']!, 'crew').map((r) => [r.weapon, r.defId])).toEqual([['AAMG', 'ge.LMG']]);
    expect(legal(engine, state, 'vehicle.abandon').some((a) => (a['remove'] as string[] | undefined)?.join() === 'AAMG')).toBe(true);
    const s = play(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['AAMG'] });
    const crew = onMap(s, 'ge.128c')[0]!;
    const lmg = onMap(s, 'ge.LMG')[0]!;
    expect(lmg.loc).toEqual({ kind: 'held', by: crew.id });
    expect(JSON.parse(lmg.tags['removedFrom'] as string)).toEqual({ vehicle: 'v', weapon: 'AAMG' });
    expect(isWeaponDisabled(s.pieces['v']!, 'AAMG')).toBe(true);
    // Removed once: nothing left to Remove.
    expect(removablesOf(engine.env(s), s.pieces['v']!, 'crew')).toEqual([]);
  });

  it('a 251/sMG crew takes its AAMG as a dm HMG; a vehicle with no Removable armament, or Remove with Scrounge, is refused', () => {
    const { engine, state } = game([spw('ge.spw251mg'), foe]);
    const s = play(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['AAMG'] });
    expect(onMap(s, 'ge.HMG')[0]!.tags['dismantled']).toBe(true);
    const none = game([spw('ge.spwNone'), foe]);
    expect(removalIllegal(none.engine.env(none.state), 'v', ['AAMG'])).toMatch(/nothing to Remove/);
    expect(check(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['AAMG'], scrounge: true })).toMatch(/not both/);
    expect(check(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['AAMG'], destroy: ['AAMG'] })).toMatch(/not also malfunctioned/);
  });

  it('a Temporary crew Removes nothing (only one "of that crew\'s nationality")', () => {
    const { engine, state } = game([spw('ge.spw2511', { tempCrew: 'crew:br.127c' }), foe]);
    expect(removalIllegal(engine.env(state), 'v', ['AAMG'])).toMatch(/own nationality/);
  });

  it('next Player Turn the crew re-enters with the LMG: it is gone, the AAMG is no longer Disabled, and the halftrack moves', () => {
    const { engine, state } = game([spw(), foe]);
    let s = endMove(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['AAMG'] }));
    const crew = onMap(s, 'ge.128c')[0]!.id;
    s = playTo(engine, playTo(engine, s, 'br', 'RPh'), 'ge', 'MPh');
    expect(legal(engine, s, 'move.reenter').some((a) => a['crew'] === crew && a['vehicle'] === 'v')).toBe(true);
    s = play(engine, s, { type: 'move.reenter', crew, vehicle: 'v' });
    expect(onMap(s, 'ge.LMG')).toEqual([]);
    expect(isWeaponDisabled(s.pieces['v']!, 'AAMG')).toBe(false);
    expect(s.pieces['v']!.tags['abandoned']).toBeUndefined();
    expect(s.pieces['v']!.tags['tempCrew']).toBeUndefined();
    s = endMove(engine, s);
    s = playTo(engine, playTo(engine, s, 'br', 'RPh'), 'ge', 'MPh');
    expect(legal(engine, s, 'vmove.begin').some((a) => (a['vehicle'] ?? (a['units'] as string[] | undefined)?.[0]) === 'v')).toBe(true);
    expect(removablesOf(engine.env(s), s.pieces['v']!, 'crew').map((r) => r.weapon)).toEqual(['AAMG']);
  });

  it('a crew holding another SW must still drop it before re-entering', () => {
    const { engine, state } = game([spw('ge.spw2511', { abandoned: true }), { id: 'c', def: 'ge.128c', side: 'ge', hex: 'yM5' }, { id: 'w', def: 'ge.LMG', side: 'ge', heldBy: 'c' }, foe]);
    expect(check(engine, state, { type: 'move.reenter', crew: 'c', vehicle: 'v' })).toMatch(/drop what it possesses/);
  });
});

describe('D6.631: a Passenger Removes as part of the unloading cost', () => {
  it('a squad unloading from a 251/sMG takes its AAMG as a dm HMG; it is offered only after unloading, and only what a Passenger may Remove', () => {
    const { engine, state } = game([spw('ge.spw251mg'), { id: 'g', def: 'ge.467', side: 'ge', aboard: 'v' }, foe]);
    expect(legal(engine, state, 'removal.passenger')).toEqual([]);
    let s = play(engine, state, { type: 'vmove.begin', vehicle: 'v' }, { type: 'pass.unload', vehicle: 'v', units: ['g'] });
    expect(legal(engine, s, 'removal.passenger').map((a) => a['weapon'])).toEqual(['AAMG']);
    expect(check(engine, s, { type: 'removal.passenger', unit: 'g', vehicle: 'v', weapon: 'CMG' })).toMatch(/nothing a Passenger may Remove/);
    s = play(engine, s, { type: 'removal.passenger', unit: 'g', vehicle: 'v', weapon: 'AAMG' });
    const hmg = onMap(s, 'ge.HMG')[0]!;
    expect(hmg.loc).toEqual({ kind: 'held', by: 'g' });
    expect(hmg.tags['dismantled']).toBe(true);
    expect(isWeaponDisabled(s.pieces['v']!, 'AAMG')).toBe(true);
    expect(legal(engine, s, 'removal.passenger')).toEqual([]);
    // Into the next Player Turn: the squad carries it and moves, and its unloading record is gone.
    s = endMove(engine, s);
    s = playTo(engine, playTo(engine, s, 'br', 'RPh'), 'ge', 'MPh');
    expect(s.pieces['g']!.tags['unloadedFrom']).toBeUndefined();
    expect(onMap(s, 'ge.HMG')[0]!.loc).toEqual({ kind: 'held', by: 'g' });
    expect(legal(engine, s, 'removal.passenger')).toEqual([]);
  });
});

const carrier = (tags: Record<string, unknown> = {}): PieceSpec => ({ id: 'c', def: 'br.carra', side: 'br', hex: 'yM5', tags: { vca: 0, ca: 0, ce: true, ...tags } });
const geFoe: PieceSpec = { id: 'x', def: 'ge.467', side: 'ge', hex: 'yA1' };

describe('D6.82/D6.83: Carrier HS', () => {
  it('the Carrier\'s crew is a 2-4-7 HS tagged as Carrier HS; it took the BMG as a LMG; next turn it re-enters as the Carrier\'s own crew', () => {
    const { engine, state } = game([carrier(), geFoe], 'br');
    let s = endMove(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'c', remove: ['BMG'] }));
    const hs = onMap(s, 'br.247h')[0]!;
    expect(hs.tags['carrierHs']).toBe(true);
    expect(onMap(s, 'br.LMG')[0]!.loc).toEqual({ kind: 'held', by: hs.id });
    s = playTo(engine, playTo(engine, s, 'ge', 'RPh'), 'br', 'MPh');
    expect(legal(engine, s, 'move.reenter').some((a) => a['crew'] === hs.id)).toBe(true);
    s = endMove(engine, play(engine, s, { type: 'move.reenter', crew: hs.id, vehicle: 'c' }));
    expect(s.pieces['c']!.tags['abandoned']).toBeUndefined();
    expect(s.pieces['c']!.tags['tempCrew']).toBeUndefined();
    expect(isWeaponDisabled(s.pieces['c']!, 'BMG')).toBe(false);
  });

  it('two Carrier HS recombine with no leader; next RPh the squad Deploys with no NTC beside its Abandoned Carrier', () => {
    const { engine, state } = game([carrier({ abandoned: true }), { id: 'h1', def: 'br.247h', side: 'br', hex: 'yM5', tags: { carrierHs: true } }, { id: 'h2', def: 'br.247h', side: 'br', hex: 'yM5', tags: { carrierHs: true } }, geFoe], 'br');
    const s = playTo(engine, state, 'br', 'RPh');
    const rec = legal(engine, s, 'rally.recombine').find((a) => (a['units'] as string[]).join() === 'h1,h2' && !a['leader']);
    expect(rec).toBeDefined();
    let t = play(engine, s, rec!);
    const squad = onMap(t, 'br.447')[0]!;
    expect(squad.tags['carrierHs']).toBe(true);
    // Its next RPh, with the Abandoned Carrier here, the squad Deploys to mount it: no leader, no NTC.
    t = playTo(engine, playTo(engine, t, 'ge', 'RPh'), 'br', 'RPh');
    const dep = legal(engine, t, 'rally.deploy').find((a) => a['unit'] === squad.id && !a['leader']);
    expect(dep).toBeDefined();
    const u = play(engine, t, dep!);
    expect(onMap(u, 'br.447')).toEqual([]);
    expect(onMap(u, 'br.247h').every((p) => p.tags['carrierHs'] === true)).toBe(true);
  });

  it('A26.213: a Carrier with its HS inside is worth its inherent crew\'s two VP; the HS outside is a HS', () => {
    const { engine, state } = game([carrier(), geFoe], 'br');
    expect(vehicleVpParts(engine.env(state), state.pieces['c']!, CARRIER_A).crew).toBe(2);
  });

  it('A26.211-.213: the Carrier is 1 + 1 for its 0 AF + 2 for its HS inside; dismounted, the HS counter is one VP, a squad of two Carrier HS two, the Abandoned Carrier two; re-entered next turn, four again', () => {
    const vp = (engine: Engine, s: GameState, id: string) => engine.env(s).query('vp.casualty', { unit: id }, 0);
    const { engine, state } = game([carrier(), geFoe], 'br');
    // A26.212: one, nothing for a MA (it has none), one for its 0 AF; A26.213 EXC: two for the Carrier HS inherently present.
    expect(vehicleVpParts(engine.env(state), state.pieces['c']!, CARRIER_A)).toEqual({ base: 1, ma: 0, af: 1, crew: 2 });
    expect(vp(engine, state, 'c')).toBe(4);
    let s = endMove(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'c' }));
    const hs = onMap(s, 'br.247h')[0]!;
    // A26.211: a HS in counter form is worth one VP; the Abandoned Carrier keeps no crew value (A26.222 EX).
    expect(vp(engine, s, hs.id)).toBe(1);
    expect(vp(engine, s, 'c')).toBe(2);
    // A26.211: a squad formed by two Carrier HS is a squad: two VP.
    const pair = game([carrier({ abandoned: true }), { id: 'h1', def: 'br.247h', side: 'br', hex: 'yM5', tags: { carrierHs: true } }, { id: 'h2', def: 'br.247h', side: 'br', hex: 'yM5', tags: { carrierHs: true } }, geFoe], 'br');
    const r = playTo(pair.engine, pair.state, 'br', 'RPh');
    const t = play(pair.engine, r, legal(pair.engine, r, 'rally.recombine').find((a) => (a['units'] as string[]).join() === 'h1,h2' && !a['leader'])!);
    expect(vp(pair.engine, t, onMap(t, 'br.447')[0]!.id)).toBe(2);
    // The next British Player Turn the HS re-enters: inherently present again, the Carrier is worth four and no HS counter is left.
    s = playTo(engine, playTo(engine, s, 'ge', 'RPh'), 'br', 'MPh');
    s = endMove(engine, play(engine, s, { type: 'move.reenter', crew: hs.id, vehicle: 'c' }));
    expect(s.pieces[hs.id]?.loc.kind ?? 'eliminated').not.toBe('hex');
    expect(vp(engine, s, 'c')).toBe(4);
  });

  it('the quick dismount: during the Carrier\'s move, stopped, a quarter of its MP; no Removal; the HS moves on', () => {
    const { engine, state } = game([carrier(), geFoe], 'br');
    // vmove.begin: the Carrier takes its start MP and stays put (stopped).
    let s = play(engine, state, legal(engine, state, 'vmove.begin').find((a) => a['vehicle'] === 'c')!);
    expect(legal(engine, s, 'vehicle.abandon').map((a) => [a['vehicle'], a['quick']])).toEqual([['c', true]]);
    expect(check(engine, s, { type: 'vehicle.abandon', vehicle: 'c', quick: true, remove: ['BMG'] })).toMatch(/Removes nothing/);
    s = play(engine, s, { type: 'vehicle.abandon', vehicle: 'c', quick: true });
    const hs = onMap(s, 'br.247h')[0]!;
    expect(hs.tags['carrierHs']).toBe(true);
    expect(hs.tags['unloadMf']).toBe(1);
    expect(onMap(s, 'br.LMG')).toEqual([]);
    expect(s.pieces['c']!.tags['abandoned']).toBe(true);
    expect(legal(engine, s, 'removal.passenger')).toEqual([]);
    // The crewless Carrier does nothing more: no Delay, ESB, start or Bounding First Fire; only the end of its move, after
    // which the HS moves on.
    while (engine.currentDecision(s)!.owner !== 'br') s = play(engine, s, { type: 'defPass' });
    const types = new Set(engine.legalActions(s, 'br').map((a) => a.type));
    for (const no of ['vmove.delay', 'asl.esb', 'esb', 'vmove.start', 'vmove.bff', 'prc.bff']) expect(types.has(no)).toBe(false);
    expect(check(engine, s, { type: 'vmove.delay', mp: 1 })).toBeTruthy();
    s = endMove(engine, s);
    expect(check(engine, s, { type: 'move.start', units: [hs.id] })).toBeNull();
    s = playTo(engine, playTo(engine, s, 'ge', 'RPh'), 'br', 'MPh');
    expect(s.pieces[hs.id]!.tags['unloadMf']).toBeUndefined();
    expect(legal(engine, s, 'move.reenter').some((a) => a['crew'] === hs.id)).toBe(true);
  });
});

describe('D6.83 with D6.5 (Q&A [K33-d] to D6.5, D6.631 & D6.83): the quick dismount takes the SW lying in the Carrier', () => {
  it('a LMG portaged in the Carrier goes with the dismounting HS, offered as its own choice; it is the HS\'s the next Player Turn', () => {
    const { engine, state } = game([carrier(), { id: 'pl', def: 'br.LMG', side: 'br', aboard: 'c' }, geFoe], 'br');
    let s = play(engine, state, legal(engine, state, 'vmove.begin').find((a) => a['vehicle'] === 'c')!);
    expect(legal(engine, s, 'vehicle.abandon').map((a) => a['sw'] ?? null)).toEqual([null, ['pl']]);
    expect(check(engine, s, { type: 'vehicle.abandon', vehicle: 'c', quick: true, sw: ['x'] })).toMatch(/lying in the Carrier/);
    s = play(engine, s, { type: 'vehicle.abandon', vehicle: 'c', quick: true, sw: ['pl'] });
    const hs = onMap(s, 'br.247h')[0]!;
    expect(s.pieces['pl']!.loc).toEqual({ kind: 'held', by: hs.id });
    while (engine.currentDecision(s)!.owner !== 'br') s = play(engine, s, { type: 'defPass' });
    s = endMove(engine, s);
    s = playTo(engine, playTo(engine, s, 'ge', 'RPh'), 'br', 'MPh');
    expect(s.pieces['pl']!.loc).toEqual({ kind: 'held', by: hs.id });
    expect(check(engine, s, { type: 'move.start', units: [hs.id] })).toBeNull();
  });
});

describe('D6.631: a weapon put back is told to both sides as put back', () => {
  it('the re-entry\'s put-back event reaches the other side\'s stream as the owner\'s does', () => {
    const { engine, state } = game([spw(), foe]);
    let s = endMove(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['AAMG'] }));
    const crew = onMap(s, 'ge.128c')[0]!.id;
    s = playTo(engine, playTo(engine, s, 'br', 'RPh'), 'ge', 'MPh');
    const t = act(engine, s, { type: 'move.reenter', crew, vehicle: 'v' } as never);
    const restored = t.events.find((e) => e.type === 'asl.removal.restored');
    expect(restored).toBeDefined();
    for (const viewer of ['ge', 'br'] as const) {
      const seen = engine.redactTransition(viewer, (x) => redactState(engine, x, viewer), s, t.events);
      const sw = (restored!.payload as { sw: string }).sw;
      const put = seen.filter((e) => (e.type === 'asl.removal.restored' || (e.type === 'piece.eliminated' && (e.payload as { reason: string }).reason === RESTORED_REASON)) && (e.payload as { sw?: string; id?: string })[e.type === 'piece.eliminated' ? 'id' : 'sw'] === sw);
      expect(put.length, viewer).toBeGreaterThan(0);
    }
  });
});

describe('D6.631 with A25.35: a MG Removed from its side\'s own Lend-Lease halftrack is that side\'s own', () => {
  const M3A1: VehicleDef = {
    id: 'am.m3a1', nationality: 'am', name: 'M3A1 ht', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 15, tow: 6, mp: 20, groundPressure: 'normal',
    af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 1, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'small', mg: { aamg: 4, aamgSecondary: [2] }, maMg: { mg: 'aamg', rof: 2 }, cs: 5,
    openTopped: true, ceDrm: 2, crewMorale: 7, cvp: 0,
    removable: [{ weapon: 'AAMG', sw: 'HMG50', dm: true }, { weapon: 'AAMG2', sw: 'MMG', dm: true }],
  };
  const LL: Record<string, CounterDef> = {
    ...counters,
    ...Object.fromEntries([M3A1, ...vehicleMgDefs(M3A1)].map((d) => [d.id, d as CounterDef])),
    'am.HMG50': { id: 'am.HMG50', nationality: 'am', kind: 'sw', type: 'HMG', fp: 8, range: 16, pp: 4, rof: 2, b: 12, repair: 2, removeOnRepair6: true, dm: true } as unknown as CounterDef,
    'ru.127c': sq('ru.127c', 'ru', 'crew', 1, 7),
  };
  const RU = { firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
  const lendLease = () =>
    makeEngine({ pieces: [{ id: 'v', def: 'am.m3a1', side: 'ru', hex: 'yM5', tags: { vca: 0, ca: 0, ce: true } }, { id: 'g', def: 'ge.467', side: 'ge', hex: 'yM8' }], scenario: RU as never, modules: ASL, counters: LL, startPhase: 'MPh', dice: Array(400).fill(3) });

  it('the Russian crew\'s .50-cal HMG fires with its printed B# and ROF, uncaptured; the same counter in German hands would be captured', () => {
    const { engine, state } = lendLease();
    const s = play(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['AAMG'] });
    const crew = onMap(s, 'ru.127c')[0]!;
    const hmg = onMap(s, 'am.HMG50')[0]!;
    expect(hmg.loc).toEqual({ kind: 'held', by: crew.id });
    const env = engine.env(s);
    expect(isCaptured(env, hmg)).toBe(false);
    expect(env.query('sw.rof', { sw: hmg.id, user: crew.id }, 0)).toBe(2);
    expect(env.query('sw.breakdown', { sw: hmg.id, user: crew.id }, null)).toBe(12);
    const plain = { ...s, pieces: { ...s.pieces, [hmg.id]: { ...hmg, tags: { ...hmg.tags, noCapturedPenalty: undefined } } } } as GameState;
    expect(isCaptured(engine.env(plain), plain.pieces[hmg.id]!)).toBe(true);
    const german = { ...s, pieces: { ...s.pieces, [hmg.id]: { ...hmg, side: 'ge', loc: { kind: 'held', by: 'g' } } } } as GameState;
    expect(isCaptured(engine.env(german), german.pieces[hmg.id]!)).toBe(true);
  });

  it('next Player Turn the crew fires it with no Captured penalty on the attack', () => {
    const { engine, state } = lendLease();
    let s = endMove(engine, play(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['AAMG'] }));
    const crew = onMap(s, 'ru.127c')[0]!.id;
    const hmg = onMap(s, 'am.HMG50')[0]!.id;
    s = playTo(engine, playTo(engine, s, 'ge', 'RPh'), 'ru', 'PFPh');
    s = play(engine, s, { type: 'dm.assemble', sw: hmg } as never);
    expect(isCaptured(engine.env(s), s.pieces[hmg]!)).toBe(false);
    expect(engine.env(s).query('sw.rof', { sw: hmg, user: crew }, 0)).toBe(2);
  });
});
