import { describe, expect, it } from 'vitest';
import type { GameState, RuleModule } from '@asl/engine';
import type { CounterDef, OrdnanceShot, VehicleDef } from '../../src';
import { aslCoreModules, isWeaponDisabled, moveState, ordnanceOf, piecesModule, removablesOf, simpleShots, turnModule, vehicleMgDefs } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * An Anti-Tank Rifle Main Armament (ASLRB British Vehicle Note Q: "[12]TH", "If listed as MA, it has a '1' Multiple ROF";
 * C7.31: the ATR used by nationalities other than the Russian, Finnish, Japanese, Italian and Dutch has a Basic TK# of 5):
 * a British Carrier B in uQ5 fires its BATR at a German halftrack two hexes away in uQ7
 * (the chart rows and To Kill numbers are checked against the real tables in `packages/content/test/carrierBatr.test.ts`).
 */
const CARRB: VehicleDef = {
  id: 'br.carrb', nationality: 'br', name: 'Carrier B', kind: 'vehicle', tracked: true, pp: 4, tow: 10, mp: 16, groundPressure: 'low',
  af: { hull: { front: 0, side: 0, rear: 0 }, turret: { front: 0, side: 0, rear: 0 } }, turret: 'NT', targetSize: 'verySmall', mg: { aamg: 2 }, cs: 3,
  alwaysCe: true, openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0,
  ma: { type: 'ATR', caliber: 14, rof: 1, b: 12, ammo: { he: false, ap: true }, maxRange: 12, noIntensive: true, ife: 1 },
  removable: [{ weapon: 'MA', sw: 'ATR' }],
};
const SPW: VehicleDef = {
  id: 'ge.spw2511', nationality: 'ge', name: 'SPW 251/1', kind: 'vehicle', tracked: false, movementType: 'halftrack', pp: 9, mp: 14, groundPressure: 'normal',
  af: { hull: { front: 1, side: 1, rear: 1 }, turret: { front: 1, side: 1, rear: 1 } }, turret: 'NT', targetSize: 'normal', mg: { bmg: 2, aamg: 2 }, cs: 5, openTopped: true, ceDrm: 2, crewMorale: 8, cvp: 0,
};
const ATR = { id: 'br.ATR', nationality: 'br', kind: 'sw', type: 'ATR', fp: 1, range: 12, pp: 1, repair: 1, removeOnRepair6: true } as unknown as CounterDef;
const HS = { id: 'br.247h', nationality: 'br', kind: 'hs', quality: '1', fp: 2, range: 4, morale: 7, brokenMorale: 7, selfRally: false, assaultFire: false, smoke: 0, elrExempt: false } as unknown as CounterDef;
// A British 3 FP squad of the test, so that 4 + 3 FP of Infantry reach the 6 column alone and the 8 column with the BATR's 1.
const SQ3 = { id: 'br.338', nationality: 'br', kind: 'squad', quality: '1', fp: 3, range: 4, morale: 8, brokenMorale: 8, selfRally: false, assaultFire: false, smoke: 0, elrExempt: false } as unknown as CounterDef;
const counters: Record<string, CounterDef> = {
  'br.carrb': CARRB as CounterDef,
  'br.338': SQ3,
  'br.ATR': ATR,
  'br.247h': HS,
  'ge.spw2511': SPW as CounterDef,
  ...Object.fromEntries([CARRB, SPW].flatMap((d) => vehicleMgDefs(d)).map((d) => [d.id, d as CounterDef])),
};
const SCEN = { firstSide: 'br', date: 'Normandy, 10 July 1944', month: 7, sides: [{ side: 'br', name: 'British', nationality: 'br', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];

function setup(spwHex = 'uQ7', squadHex = 'uQ8') {
  const pieces: PieceSpec[] = [
    { id: 'v', def: 'br.carrb', side: 'br', hex: 'uQ5', tags: { vca: 2, ce: true } },
    { id: 't', def: 'ge.spw2511', side: 'ge', hex: spwHex, tags: { vca: 0 } },
    { id: 'e', def: 'ge.467', side: 'ge', hex: squadHex },
  ];
  return makeEngine({ board: 'u', scenario: SCEN, modules: ASL, counters, startPhase: 'PFPh', seed: 'batr', pieces, dice: Array(400).fill(3) });
}
const shot = (target = 'uQ7'): OrdnanceShot => ({ weapon: 'v', target, targetType: 'VTT', ca: 2 });

describe('British Vehicle Note Q: the Carrier B fires its BATR MA on the ATR To Hit row', () => {
  it('is an ATR as ordnance: AP only, 12 hexes, a "1" Multiple ROF', () => {
    const { engine, state } = setup();
    const env = engine.env(state);
    const g = ordnanceOf(env, state.pieces['v']!)!;
    expect(g).toMatchObject({ type: 'ATR', rof: 1, maxRange: 12, ammo: { he: false, ap: true }, vehicle: true, mount: 'NT' });
    // Offered at the halftrack (the chart rows themselves: `packages/content/test/carrierBatr.test.ts`).
    const shots = simpleShots(env, 'br', ['uQ7'], 'prep');
    expect(shots.some((s) => s.weapon === 'v' && s.target === 'uQ7' && s.targetType === 'VTT')).toBe(true);
  });

  it('fires at the halftrack: an AP shot, its To Kill DR on the halftrack', () => {
    const { engine, state } = setup();
    engine.forceDice(2, 1, 2, 2);
    const r = act(engine, state, { type: 'fire.ordnance', shot: shot() } as never);
    expect(r.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload).toMatchObject({ weapon: 'v', ammo: 'AP', range: 2 });
    expect(r.events.find((e) => e.type === 'sk3.toKill')!.payload).toMatchObject({ weapon: 'v', target: 't' });
    // A 14mm ATR acquires nothing: C6.5 grants the Acquired counter to a Gun or MA "of >= 20mm", not to a LATW.
    expect(r.events.some((e) => e.type === 'sk2.acquired')).toBe(false);
    expect(Object.keys(r.state.pieces['v']!.tags).filter((k) => k.startsWith('acq'))).toEqual([]);
  });

  it('into the next Player Turn: the Carrier moves and fires again', () => {
    const { engine, state } = setup();
    engine.forceDice(6, 6);
    let s = act(engine, state, { type: 'fire.ordnance', shot: shot() } as never).state;
    s = playTo(engine, s, 'ge', 'PFPh');
    s = playTo(engine, s, 'br', 'PFPh');
    expect(s.turn).toBe(2);
    expect(engine.validate(s, { type: 'fire.ordnance', shot: shot(), side: 'br', decisionId: engine.currentDecision(s)!.id } as never)).toBeNull();
    s = playTo(engine, s, 'br', 'MPh');
    expect(engine.legalActions(s, 'br').some((a) => a.type === 'vmove.start' && a['vehicle'] === 'v')).toBe(true);
  });
});

/*
 * ASLRB C13.24: "An ATR can be used against Personnel targets with one FP as Small Arms Fire (no To Hit DR is necessary and
 * therefore it may be used as part of a FG but it has no Long Range capability; i.e., it may not be fired beyond 12 hexes). An
 * ATR leaves no Residual FP even if it attacks as part of a FG." The BATR MA does so as its IFE of 1. British Vehicle Note Q:
 * it "may be Scrounged/Removed".
 */
const fireEvents = (events: { type: string; payload: unknown }[]) => events.filter((e) => e.type === 'sk1.fire.attack').map((e) => e.payload as Record<string, unknown>);

describe('ASLRB C13.24: the BATR MA attacks Personnel with one FP', () => {
  it('is offered as IFE at the squad, attacks on the IFT with 1 FP and no To Hit DR, and may not fire beyond 12 hexes', () => {
    const { engine, state } = setup();
    const env = engine.env(state);
    const shots = simpleShots(env, 'br', ['uQ8'], 'prep');
    expect(shots.some((s) => s.weapon === 'v' && s.target === 'uQ8' && s.targetType === 'IFE')).toBe(true);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { weapon: 'v', target: 'uQ8', targetType: 'IFE', ca: 2 } } as never);
    const [attack] = fireEvents(r.events);
    expect(attack).toMatchObject({ fp: 1 });
    expect(r.events.some((e) => e.type === 'sk2.ordnance.toHit')).toBe(false);
    // 13 hexes east: refused whichever way the Carrier turns.
    const far = setup('uQ7', 'uDD5');
    const whys = [0, 1, 2, 3, 4, 5].map((ca) => far.engine.validate(far.state, { type: 'fire.ordnance', shot: { weapon: 'v', target: 'uDD5', targetType: 'IFE', ca }, side: 'br', decisionId: far.engine.currentDecision(far.state)!.id } as never));
    expect(whys.every((w) => w !== null)).toBe(true);
    expect(whys.some((w) => /maximum range/.test(w!))).toBe(true);
    expect(simpleShots(far.engine.env(far.state), 'br', ['uDD5'], 'prep').some((x) => x.weapon === 'v')).toBe(false);
  });

  it('fires as Defensive First Fire, and the Carrier fires again next Player Turn', () => {
    const { engine, state } = makeEngine({
      board: 'u', scenario: { ...SCEN, firstSide: 'ge' }, modules: ASL, counters, startPhase: 'MPh', seed: 'batr', dice: Array(400).fill(4),
      pieces: [
        { id: 'v', def: 'br.carrb', side: 'br', hex: 'uQ5', tags: { vca: 2, ca: 2, ce: true } },
        { id: 'e', def: 'ge.467', side: 'ge', hex: 'uQ9' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['e'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ8' }).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    const ife = engine.legalActions(s, 'br').find((a) => a.type === 'defFire.ordnance' && (a['shot'] as OrdnanceShot).targetType === 'IFE');
    expect(ife).toBeDefined();
    const r = act(engine, s, ife!);
    expect(fireEvents(r.events)).toHaveLength(1);
    expect(fireEvents(r.events)[0]).toMatchObject({ fp: 1 });
    s = playTo(engine, r.state, 'br', 'PFPh');
    expect(s.pieces['v']!.tags['fire']).toBeUndefined();
    expect(engine.legalActions(s, 'br').some((a) => a.type === 'fire.ordnance' && (a['shot'] as OrdnanceShot).weapon === 'v')).toBe(true);
  });
});

describe('British Vehicle Note Q: the BATR "may be Scrounged/Removed"', () => {
  it('its abandoning crew Removes it as an ATR; the MA is Disabled; re-entering next turn puts it back', () => {
    const { engine, state } = makeEngine({
      board: 'u', scenario: SCEN, modules: ASL, counters, startPhase: 'MPh', seed: 'batr', dice: Array(400).fill(3),
      pieces: [{ id: 'v', def: 'br.carrb', side: 'br', hex: 'uQ5', tags: { vca: 2, ca: 2, ce: true } }, { id: 'e', def: 'ge.467', side: 'ge', hex: 'uA1' }],
    });
    expect(removablesOf(engine.env(state), state.pieces['v']!, 'crew').map((r) => [r.weapon, r.defId])).toEqual([['MA', 'br.ATR']]);
    let s = act(engine, state, { type: 'vehicle.abandon', vehicle: 'v', remove: ['MA'] } as never).state;
    const atr = Object.values(s.pieces).find((p) => p.defId === 'br.ATR' && p.loc.kind === 'held')!;
    expect(atr).toBeDefined();
    expect(isWeaponDisabled(s.pieces['v']!, 'MA')).toBe(true);
    const crew = (atr.loc as { by: string }).by;
    for (let i = 0; i < 6 && moveState(engine.env(s)); i++) {
      const d = engine.currentDecision(s)!;
      const a = engine.legalActions(s, d.owner).find((x) => x.type === 'defPass' || x.type === 'move.end' || x.type === 'vmove.end');
      if (!a) break;
      s = act(engine, s, a).state;
    }
    s = playTo(engine, playTo(engine, s, 'ge', 'RPh'), 'br', 'MPh');
    s = act(engine, s, { type: 'move.reenter', crew, vehicle: 'v' } as never).state;
    expect(isWeaponDisabled(s.pieces['v']!, 'MA')).toBe(false);
    expect(s.pieces[atr.id]?.loc.kind ?? 'eliminated').toBe('eliminated');
  });

  it('a squad scrounging the wreck takes the BATR as an ATR and the AAMG as a LMG (dr 2); both are Disabled', () => {
    const { engine, state } = makeEngine({
      board: 'u', scenario: SCEN, modules: ASL, counters, startPhase: 'RPh', seed: 'batr', dice: [2, ...Array(400).fill(3)],
      pieces: [{ id: 'v', def: 'br.carrb', side: 'br', hex: 'uQ5', tags: { vca: 2, ca: 2, wreck: true } }, { id: 'sq', def: 'br.458', side: 'br', hex: 'uQ5' }, { id: 'e', def: 'ge.467', side: 'ge', hex: 'uA1' }],
    });
    const r = act(engine, state, { type: 'rally.scrounge', unit: 'sq', vehicle: 'v' } as never);
    const got = Object.values(r.state.pieces).filter((p) => p.loc.kind === 'held' && p.loc.by === 'sq').map((p) => p.defId).sort();
    expect(got).toEqual(['br.ATR', 'br.LMG']);
    expect(isWeaponDisabled(r.state.pieces['v']!, 'MA') && isWeaponDisabled(r.state.pieces['v']!, 'AAMG')).toBe(true);
  });
});

/*
 * C13.24: "no To Hit DR is necessary and therefore it may be used as part of a FG ... An ATR leaves no Residual FP even if it
 * attacks as part of a FG." D6.64: a CE Carrier joins a multi-unit FG with its non-ordnance weapons. A British 4-5-8 and a 3 FP
 * squad stand with the Carrier B in uQ5; a German 4-6-7 is in uQ8.
 */
describe('ASLRB C13.24, D6.64: the BATR in a Fire Group', () => {
  const OPEN = { uQ5: { terrain: 'open' }, uQ6: { terrain: 'open' }, uQ7: { terrain: 'open' }, uQ8: { terrain: 'open' }, uQ9: { terrain: 'open' } };
  const fgGame = (phase: string, first: string) =>
    makeEngine({
      board: 'u', scenario: { ...SCEN, firstSide: first }, modules: ASL, counters, startPhase: phase, seed: 'batr', terrain: OPEN as never, dice: Array(400).fill(4),
      pieces: [
        { id: 'v', def: 'br.carrb', side: 'br', hex: 'uQ5', tags: { vca: 2, ca: 2, ce: true } },
        { id: 'b1', def: 'br.458', side: 'br', hex: 'uQ5' },
        { id: 'b2', def: 'br.338', side: 'br', hex: 'uQ5' },
        { id: 'e', def: 'ge.467', side: 'ge', hex: first === 'br' ? 'uQ8' : 'uQ9' },
      ],
    });
  const FG = { units: ['b1', 'b2'], sw: ['v'], target: 'uQ8' };

  it('is offered in a Fire Group with the Infantry in its Location, and the Fire Group attacks with 4 + 3 + 1 = 8 FP', () => {
    const { engine, state } = fgGame('PFPh', 'br');
    const offered = engine.legalActions(state, 'br').filter((a) => a.type === 'fire').map((a) => a['decl'] as { units: string[]; sw: string[]; target: string });
    expect(offered.some((d) => d.target === 'uQ8' && d.sw.includes('v') && d.units.includes('b1') && d.units.includes('b2'))).toBe(true);
    const r = act(engine, state, { type: 'fire', decl: FG } as never);
    expect(fireEvents(r.events)[0]).toMatchObject({ fp: 8 });
  });

  it('as Defensive First Fire it leaves the Residual FP of the Infantry alone: the 6 column halved, 2, not the 8 column\'s 4', () => {
    const { engine, state } = fgGame('MPh', 'ge');
    let s = act(engine, state, { type: 'move.start', units: ['e'] } as never).state;
    s = act(engine, s, { type: 'move.step', to: 'uQ8' } as never).state;
    expect(engine.currentDecision(s)?.kind).toBe('firstFire');
    const r = act(engine, s, { type: 'defFire', decl: FG } as never);
    expect(fireEvents(r.events)[0]).toMatchObject({ fp: 8 });
    expect(r.state.hexMarkers['uQ8']?.['residualFp']).toBe(2);
    // Into the British Player Turn: the Carrier and the squads fire again.
    s = playTo(engine, r.state, 'br', 'PFPh');
    expect(s.pieces['v']!.tags['fire']).toBeUndefined();
  });
});
