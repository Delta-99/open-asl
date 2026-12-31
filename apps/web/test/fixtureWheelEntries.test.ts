import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, Piece } from '@asl/engine';
import { ASL_TESTBED_ORDNANCE_SCENARIO, fixtureActions, newGame, scenarioById } from '@asl/content';
import { gunFirstFireMode, mmc } from '@asl/rules';
import { caChangeFor, caseJShotLimits, shotOptions, splitShotOptions } from '../src/game/ordnance';
import { crewEntries, reenterHookEntries } from '../src/game/towing';
import { slow } from '../../../testing/slow';

/*
 * What the wheel offers in two dev fixtures, as the app builds them: the "· one MP" twin of each Vehicle shot in Defensive
 * First Fire at a tank that spent two MP entering a Location (ASLRB C6.17), and the entries of each crew counter of a stack
 * without one being ticked first (C10.51, D5.42).
 */
const build = (scenario: Parameters<typeof newGame>[0], id: string, seed = 'fixture-test'): { engine: Engine; s: GameState } => {
  const g = newGame(scenario, seed);
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
};
const byDef = (s: GameState, def: string): Piece => Object.values(s.pieces).find((p) => p.defId === def)!;

describe('ord-moving: the Gun\'s Vehicle shots at the M4A3 in the CC10 brush (ASLRB C6.17)', () => {
  // As the wheel builds them: each Vehicle shot, its "· one MP" twin, then the C6.17 limit on each (Intensive Fire once
  // the Gun has fired).
  const shots = (engine: Engine, s: GameState) => {
    const env = engine.env(s);
    const gun = byDef(s, 'ge.AT75L').id;
    const mode = gunFirstFireMode(env, { weapon: gun, target: 'uCC10', targetType: 'VTT' });
    return caseJShotLimits(env, gun, mode, splitShotOptions(env, gun, mode, shotOptions(env, gun, mode)), !!s.pieces[gun]!.tags['fire']).filter((o) => o.type === 'VTT');
  };

  it('lists each available Vehicle shot twice, plain and credited one MP', () => {
    const { engine, s } = build(ASL_TESTBED_ORDNANCE_SCENARIO, 'ord-moving');
    const vtt = shots(engine, s);
    const plain = vtt.filter((o) => !o.mpSplit && o.available);
    expect(plain.length).toBeGreaterThan(0);
    for (const o of plain) expect(vtt.some((x) => x.mpSplit && x.ammo === o.ammo && x.available && x.label.endsWith('· one MP'))).toBe(true);
    // The tank is 13 hexes off: each Deliberate Immobilization shot is greyed with the engine's range reason (C5.71).
    const di = vtt.filter((o) => o.deliberateImmobilization);
    expect(di.length).toBeGreaterThan(0);
    for (const o of di) {
      expect(o.available).toBe(false);
      expect(o.hint).toMatch(/six hexes or less.*C5\.71/);
    }
  }, slow(60_000));

  it('offers the Vehicle shots at a tank outside the Covered Arc: the Gun turns as it fires (SK4 3.2.4; ASLRB C5.1)', () => {
    const { engine, s } = build(ASL_TESTBED_ORDNANCE_SCENARIO, 'ord-moving');
    const gun = byDef(s, 'ge.AT75L');
    const turned: GameState = { ...s, pieces: { ...s.pieces, [gun.id]: { ...gun, tags: { ...gun.tags, ca: (Number(gun.tags['ca']) + 3) % 6 } } } };
    const ca = caChangeFor(engine.env(turned), gun.id, 'uCC10');
    expect(ca).not.toBeNull();
    // The same shots stay open as with the tank in the arc, and the turning shot the click declares is accepted.
    const open = (state: GameState) => shots(engine, state).filter((o) => o.available).map((o) => o.label);
    expect(open(s).length).toBeGreaterThan(0);
    expect(open(turned)).toEqual(open(s));
    const d = engine.currentDecision(turned)!;
    expect(engine.validate(turned, { type: 'defFire.ordnance', shot: { weapon: gun.id, target: 'uCC10', targetType: 'VTT', ca: ca! }, side: d.owner, decisionId: d.id } as Action)).toBeNull();
  }, slow(60_000));

  it('after a plain shot has used 1.5 of the two MP, the Gun\'s next shot there is refused with the C6.17 reason', () => {
    // The first match seed whose plain shot leaves the tank and the Gun able to go on (a hit may wreck or shock it).
    let found = false;
    for (const seed of ['fixture-test', 'a', 'b', 'c', 'd', 'e', 'f', 'g']) {
      const { engine, s } = build(ASL_TESTBED_ORDNANCE_SCENARIO, 'ord-moving', seed);
      const gun = byDef(s, 'ge.AT75L').id;
      const d = engine.currentDecision(s)!;
      const t = engine.submit(s, { type: 'defFire.ordnance', shot: { weapon: gun, target: 'uCC10', targetType: 'VTT' }, side: d.owner, decisionId: d.id } as Action).state;
      const tank = byDef(t, 'am.M4A3');
      if (tank.tags['wreck'] || tank.tags['shock'] || t.pieces[gun]!.tags['malf'] || engine.currentDecision(t)?.kind !== 'firstFire') continue;
      found = true;
      // The menu greys every Vehicle shot with the engine's C6.17 reason (the target is the tank's Location), with no
      // "one MP" twin left.
      const vtt = shots(engine, t);
      expect(vtt.length).toBeGreaterThan(0);
      for (const o of vtt.filter((x) => !x.deliberateImmobilization)) {
        expect(o.available).toBe(false);
        expect(o.hint).toMatch(/0\.5 MP here.*C6\.17/);
      }
      expect(vtt.some((o) => o.mpSplit)).toBe(false);
      // The shot the entry declares (Intensive Fire once ROF is lost) is refused at CC10: 0.5 MP left there (C6.17).
      const d2 = engine.currentDecision(t)!;
      const intensive = !!t.pieces[gun]!.tags['fire'];
      const why = engine.validate(t, { type: 'defFire.ordnance', shot: { weapon: gun, target: 'uCC10', targetType: 'VTT', ...(intensive ? { intensive } : {}) }, side: d2.owner, decisionId: d2.id } as Action);
      expect(why).toMatch(/0\.5 MP here.*C6\.17/);
      break;
    }
    expect(found).toBe(true);
  }, slow(120_000));
});

describe('tow-two-crews: both crew counters in C5 have their own entries (ASLRB D5.42)', () => {
  it('the SPW\'s crew may enter it (and hook up the PaK); the PaK\'s crew has the same entries greyed', () => {
    const { engine, s } = build(scenarioById('asl-testbed-towing')!, 'tow-two-crews');
    const env = engine.env(s);
    const d = engine.currentDecision(s)!;
    const check = (a: Omit<Action, 'side' | 'decisionId'>) => engine.validate(s, { ...a, side: d.owner, decisionId: d.id } as Action);
    const vs = Object.values(s.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === 'uC5' && p.defId === 'ge.spw2511');
    const crews = Object.values(s.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === 'uC5' && mmc(env, p)?.kind === 'crew');
    expect(crews).toHaveLength(2);
    const entries = (crew: Piece) => [...crewEntries(env, crew, vs, check), ...vs.flatMap((v) => reenterHookEntries(env, crew, v, check))].map((e) => ({ label: e.label, disabled: !!e.disabled }));
    const pakCrew = crews.find((c) => c.defId === 'ge.228c')!;
    const spwCrew = crews.find((c) => c !== pakCrew)!;
    expect(entries(spwCrew)).toEqual([
      { label: 'Enter SPW 251/1 as its crew', disabled: false },
      { label: 'Enter SPW 251/1 and hook up 37L AT Gun', disabled: false },
    ]);
    expect(entries(pakCrew).filter((e) => e.label.startsWith('Enter'))).toEqual([
      { label: 'Enter SPW 251/1 as its crew', disabled: true },
      { label: 'Enter SPW 251/1 and hook up 37L AT Gun', disabled: true },
    ]);
  }, slow(60_000));
});
