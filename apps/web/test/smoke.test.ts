import { describe, expect, it } from 'vitest';
import type { Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { aslCoreModules, moveState, piecesModule, smoke12Counters, turnModule, type HexTerrainSpec, type SmokeThrow } from '@asl/rules';
import { sk1CoreModules } from '../../../packages/rules/src/sk1';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { act, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { grenadeEntries, grenadeEntryLeaves, grenadeHandleSpots, grenadeThrow, grenadeTargets, grenadeThrowers, moreThrowers, throwLine } from '../src/game/grenades';
import { driftLinesByHex, grenadeChits, smoke58Chits } from '../src/game/smoke';

/*
 * What the moving stack is offered for SMOKE and WP grenades (SK1 3.3; ASLRB A24.1, A24.3, A25.34, A25.46): the wheel's
 * "Smoke…" and "WP…" entries, enabled, greyed with the engine's reason, or absent; who may throw which kind; the Locations of
 * each hex with their MF and refusals (an upper level among them); the throw list's lines; the counters on the map.
 */
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
/** zK4: a Two Story House with an inherent stairwell; zK5 woods. */
const TERRAIN: Record<string, HexTerrainSpec> = {
  zK4: { terrain: 'building-stone', buildingId: 'z-T2', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 },
  zK5: { terrain: 'woods' },
};
const far: PieceSpec = { id: 'far', def: 'ge.467', side: 'ge', hex: 'zA10' };
/** The test set's 7-6-8 (SMOKE exponent 3: WP 2) and 6-6-6 (SMOKE 1: WP 0). */
const am768 = (id: string, level?: number): PieceSpec => ({ id, def: 'am.768', side: 'am', hex: 'zK4', ...(level ? { level } : {}) });
const am666 = (id: string): PieceSpec => ({ id, def: 'am.666', side: 'am', hex: 'zK4' });

function moving(pieces: PieceSpec[], o: { asl?: boolean; date?: string; sides?: unknown; dice?: number[]; first?: string; ground?: string } = {}) {
  const { engine, state } = makeEngine({
    board: 'z',
    terrain: TERRAIN,
    scenario: { firstSide: o.first ?? 'am', ...(o.date ? { date: o.date } : {}), ...(o.sides ? { sides: o.sides } : {}), ...(o.ground ? { weather: { ground: o.ground, wind: { from: 'W', force: 'calm' } } } : {}) } as never,
    modules: o.asl === false ? SK : ASL,
    startPhase: 'MPh',
    pieces: [...pieces, far],
    ...(o.dice ? { dice: o.dice } : {}),
  }) as { engine: Engine; state: GameState };
  const side = o.first ?? 'am';
  const s = act(engine, state, { type: 'move.start', units: pieces.map((p) => p.id) }).state;
  const env = engine.env(s);
  const check = (throws: SmokeThrow[]) => engine.validate(s, { side, decisionId: engine.currentDecision(s)!.id, type: 'move.smoke', throws } as never);
  return { engine, s, env, ms: moveState(env)!, check };
}

describe('the "Smoke…" and "WP…" wheel entries (ASLRB A24.1, A24.3, A25.34, A25.46)', () => {
  it('a U.S. squad that may place WP: both entries enabled, each naming its thrower and need', () => {
    const { env, ms } = moving([am768('a1')]);
    const entries = grenadeEntries(env, ms, { fullAsl: true, plan: [] });
    expect(entries.map((e) => [e.kind, e.label, e.disabled])).toEqual([
      ['smoke', 'Smoke… · 7³-6-8 dr ≤ 3', false],
      ['wp', 'WP… · 7³-6-8 dr ≤ 2', false],
    ]);
    expect(entries[1]!.hint).toMatch(/every unit in that Location, friend or foe, takes a NMC/);
  });

  it('in Mud or Deep Snow, greyed up front outside a building (E3.734); inside one still offered', () => {
    for (const ground of ['mud', 'deepSnow']) {
      const out = moving([{ ...am768('a1'), hex: 'zK5' }], { ground });
      for (const e of grenadeEntries(out.env, out.ms, { fullAsl: true, plan: [] })) {
        expect(e.disabled, `${ground} ${e.kind}`).toBe(true);
        expect(e.hint).toMatch(/outside a building \(ASLRB E3\.734\)/);
      }
      const inside = moving([am768('a1')], { ground });
      expect(grenadeEntries(inside.env, inside.ms, { fullAsl: true, plan: [] }).find((e) => e.kind === 'smoke')!.disabled).toBe(false);
    }
  });

  it('greyed with the engine\'s reason when no mover may place WP: WP exponent 0', () => {
    const { env, ms } = moving([am666('a2')]);
    const wp = grenadeEntries(env, ms, { fullAsl: true, plan: [] }).find((e) => e.kind === 'wp')!;
    expect(wp).toMatchObject({ label: 'WP…', disabled: true });
    expect(wp.hint).toMatch(/WP exponent 0/);
  });

  it('greyed for British squads before 1944 (A25.46); absent for an army that never places WP and in the Starter Kit', () => {
    const br = moving([{ id: 'b1', def: 'br.457', side: 'br', hex: 'zK4' }], {
      first: 'br',
      date: '1943-06-01',
      sides: [
        { side: 'br', name: 'British', nationality: 'br', elr: 3 },
        { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
      ],
    });
    const brWp = grenadeEntries(br.env, br.ms, { fullAsl: true, plan: [] }).find((e) => e.kind === 'wp')!;
    expect(brWp.disabled).toBe(true);
    expect(brWp.hint).toMatch(/British squads place WP grenades only from 1944/);
    const ge = moving([{ id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK4' }], { first: 'ge' });
    expect(grenadeEntries(ge.env, ge.ms, { fullAsl: true, plan: [] }).map((e) => e.kind)).toEqual(['smoke']);
    const sk = moving([am768('a1')], { asl: false });
    expect(grenadeEntries(sk.env, sk.ms, { fullAsl: false, plan: [] }).map((e) => [e.label, e.disabled])).toEqual([['Smoke…', false]]);
  });

  it('a mixed stack: the 7-6-8 may throw WP, the 6-6-6 only Smoke; one throws Smoke and the other WP for one expenditure', () => {
    const { engine, s, env, ms, check } = moving([am768('a1'), am666('a2')], { dice: [1, 1, ...Array(20).fill(4)] });
    expect(grenadeThrowers(env, ms, 'wp', [])).toEqual(['a1']);
    expect(grenadeThrowers(env, ms, 'smoke', []).sort()).toEqual(['a1', 'a2']);
    expect(grenadeEntries(env, ms, { fullAsl: true, plan: [] }).find((e) => e.kind === 'wp')!.disabled).toBe(false);
    // The 6-6-6 picks its Smoke target first; then the 7-6-8, the only WP thrower, throws WP into the woods.
    const woods = (u: string, kind: 'smoke' | 'wp', plan: SmokeThrow[]) => grenadeTargets(env, ms, u, kind, plan, check, true).get('zK5')!.find((t) => !t.why)!;
    const first = grenadeThrow(env, ms, 'a2', 'smoke', woods('a2', 'smoke', []));
    expect(moreThrowers(env, ms, [first])).toBe(true);
    const second = grenadeThrow(env, ms, 'a1', 'wp', woods('a1', 'wp', [first]));
    expect(moreThrowers(env, ms, [first, second])).toBe(false);
    expect([first, second].map((t) => throwLine(env, ms, t, (l) => l.slice(1)))).toEqual(['6¹-6-6 → K5 Smoke dr ≤ 1', '7³-6-8 → K5 WP dr ≤ 2']);
    expect(check([first, second])).toBeNull();
    const t = act(engine, s, { type: 'move.smoke', throws: [first, second] } as never);
    expect(smoke12Counters(t.state.hexMarkers['zK5'])).toEqual([{ kind: 'smoke', level: 0 }, { kind: 'wp', level: 0 }]);
    expect((t.events as LoggedEvent[]).some((e) => e.type === 'asl.wp.nmc')).toBe(true);
  });
});

describe('reopening the wheel with a throw planned (ASLRB A4.2: one stack, one expenditure, throws for any purpose)', () => {
  it('two squads both throw Smoke: the entry names the second thrower and keeps the first throw', () => {
    const { env, ms, check } = moving([am768('a1'), am768('a2')]);
    const first = grenadeThrow(env, ms, 'a1', 'smoke', grenadeTargets(env, ms, 'a1', 'smoke', [], check, true).get('zK5')!.find((t) => !t.why)!);
    const entries = grenadeEntries(env, ms, { fullAsl: true, plan: [first] });
    const smoke = entries.find((e) => e.kind === 'smoke')!;
    expect([smoke.label, smoke.disabled]).toEqual(['Smoke… · 7³-6-8 dr ≤ 3', false]);
    expect(smoke.hint).toMatch(/^Adds a throw to the 1 planned/);
    expect(grenadeThrowers(env, ms, 'smoke', [first])).toEqual(['a2']);
    // Choosing "Smoke…" again keeps the plan; only with nothing planned does it leave grenade mode.
    expect(grenadeEntryLeaves(true, 'smoke', 'smoke', [first])).toBe(false);
    expect(grenadeEntryLeaves(true, 'smoke', 'smoke', [])).toBe(true);
    expect(grenadeEntryLeaves(false, 'smoke', 'smoke', [])).toBe(false);
    const second = grenadeThrow(env, ms, 'a2', 'smoke', grenadeTargets(env, ms, 'a2', 'smoke', [first], check, true).get('zK4')!.find((t) => !t.why)!);
    expect(check([first, second])).toBeNull();
    // Every thrower planned: the entries are greyed and point at THROW.
    const done = grenadeEntries(env, ms, { fullAsl: true, plan: [first, second] });
    expect(done.every((e) => e.disabled && /THROW on the map/.test(e.hint))).toBe(true);
  });

  it('the Starter Kit entry does the same', () => {
    const { env, ms, check } = moving([am666('a1'), am666('a2')], { asl: false });
    const first = grenadeThrow(env, ms, 'a1', 'smoke', grenadeTargets(env, ms, 'a1', 'smoke', [], check, false).get('zK4')!.find((t) => !t.why)!);
    const [entry] = grenadeEntries(env, ms, { fullAsl: false, plan: [first] });
    expect(entry!.disabled).toBe(false);
    expect(entry!.hint).toMatch(/^Adds a throw to the 1 planned: .*6-6 throws \(Smoke exponent 1\)/);
  });
});

describe('the target Locations of a hex (ASLRB A24.1)', () => {
  it('from level 1 of a house: its own Location for 1 MF, the ground below for 2; the next hex\'s ground refused with the reason', () => {
    const { env, ms, check } = moving([am768('a1', 1)]);
    const targets = grenadeTargets(env, ms, 'a1', 'wp', [], check, true);
    const own = targets.get('zK4')!;
    expect(own.map((t) => [t.loc, t.mf, t.why])).toEqual([
      ['zK4', 2, null],
      ['zK4:1', 1, null],
    ]);
    // A hex of more than one open Location asks which on its wheel; the throw names the ground (not the default, its own level).
    expect(grenadeThrow(env, ms, 'a1', 'wp', own[0]!)).toEqual({ unit: 'a1', target: 'zK4', loc: 'zK4', wp: true });
    expect(grenadeThrow(env, ms, 'a1', 'wp', own[1]!)).toEqual({ unit: 'a1', target: 'zK4', wp: true });
    expect(targets.get('zK5')![0]!.why).toMatch(/upper building level/);
  });

  it('from the ground: up the stairwell into level 1 for 2 MF, only on a subsequent dr 1–3 (marked up)', () => {
    const { env, ms, check } = moving([am768('a1')]);
    const up = grenadeTargets(env, ms, 'a1', 'smoke', [], check, true).get('zK4')!.find((t) => t.loc === 'zK4:1')!;
    expect(up).toMatchObject({ mf: 2, up: true, why: null });
  });

  it('the Starter Kit offers each hex as one target, as built', () => {
    const { env, ms, check } = moving([am768('a1')], { asl: false });
    const targets = grenadeTargets(env, ms, 'a1', 'smoke', [], check, false);
    expect(targets.size).toBe(7);
    expect(targets.get('zK4')).toEqual([{ target: 'zK4', loc: 'zK4', mf: 1, up: false, why: null }]);
  });
});

describe('the counters on the map (ASLRB A24.11, A24.61)', () => {
  it('½" grenades by kind and level: Smk12 and WP12', () => {
    expect(grenadeChits({ smoke12: 's@0,w@1' }).map((c) => [c.marker, c.level, c.label])).toEqual([
      ['Smk12', 0, 'Smoke grenade (+2)'],
      ['WP12', 1, 'WP grenade (+1, four levels) on level 1'],
    ]);
    expect(grenadeChits({ smoke: 2 }).map((c) => c.marker)).toEqual(['Smk12', 'Smk12']);
  });

  it('drifting WP on the gray WP1gr counter; the dashed line found from the source and from each drift hex', () => {
    expect(smoke58Chits({ smoke58: 'wp.d@drift~zK4#1~1' })[0]).toEqual({ marker: 'WP1gr', label: 'Drifting WP (+1)' });
    const { engine, state } = makeEngine({ board: 'z', modules: ASL, pieces: [far] }) as { engine: Engine; state: GameState };
    // A chain as the drift rules lay it in a Mild Breeze: the source counter numbered, its gray counters downwind.
    const hexMarkers = { zK4: { smoke58: 'smoke@am#1' }, zK5: { smoke58: 'smoke.d@drift~zK4#1~0' }, zK6: { smoke58: 'smoke.d@drift~zK4#1~0' } };
    const lines = driftLinesByHex(engine.env({ ...state, hexMarkers }));
    expect(lines.get('zK4')).toEqual([{ source: 'zK4', hexes: ['zK5', 'zK6'] }]);
    expect(lines.get('zK6')).toEqual(lines.get('zK4'));
    expect(lines.get('zK7')).toBeUndefined();
  });
});

describe('the grenade handles on the map', () => {
  it('sit on the moving stack\'s own counter, tags level beside them, off the centres of the stack\'s hex and of every adjacent hex', () => {
    // Hex heights from the stack's centre, screen y down; the six neighbours of a hex (flat-topped, in columns).
    const neighbours = [[0, -1], [0.866, -0.5], [0.866, 0.5], [0, 1], [-0.866, 0.5], [-0.866, -0.5]];
    const R = 0.17; // a handle's radius at full size (11 px of a 64.5 px hex)
    const TAG = 0.11; // half a tag's height
    for (let n = 1; n <= 6; n++) {
      const spots = grenadeHandleSpots(n).map((s) => ({ ...s, x: Math.sin((s.angle * Math.PI) / 180) * s.dist, y: -Math.cos((s.angle * Math.PI) / 180) * s.dist }));
      for (const s of spots) {
        // On the counter, not over the hex's own centre (the stack's own Location is a target too).
        expect(s.dist).toBeLessThan(0.5);
        expect(Math.hypot(s.x, s.y)).toBeGreaterThan(R + 0.05);
        // The tag runs out on its own side, level with the handle: never across a neighbour's centre.
        expect(s.tagSide).toBe(s.x > 0 ? 'right' : 'left');
        for (const [nx, ny] of neighbours) if (Math.sign(nx!) === Math.sign(s.x)) expect(Math.abs(ny! - s.y)).toBeGreaterThan(TAG);
      }
      // No two handles overlap.
      for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) expect(Math.hypot(spots[i]!.x - spots[j]!.x, spots[i]!.y - spots[j]!.y)).toBeGreaterThanOrEqual(2 * R - 1e-9);
    }
  });
});

