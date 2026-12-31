import { describe, expect, it } from 'vitest';
import type { GameState, PieceId, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, FT_CONCEALED_VEHICLE, aslConcealmentModules, aslCoreModules, piecesModule, redactState, sk2CoreModules, sk3CoreModules, turnModule, type FireDeclaration } from '@asl/rules';
import { sk1CoreModules } from '../../../packages/rules/src/sk1';
import { RU_VS_GE, makeEngine, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { MOL_HANDLE_DIST, flameTkDetail, kindleMolNote, molCardLine, molEntries, molHandles, molTkShown } from '../src/game/molotov';

/*
 * The Molotov Cocktail as the player is offered it (ASLRB A22.611, A22.612): one "Fire with a MOL" entry and one "MOL at
 * <AFV>" per AFV the side may predesignate, greyed with the engine's reason; the thrower used at once when only one unit can
 * throw, otherwise chosen by handles on the map, each with its MOL Check need, a unit that cannot throw greyed with why.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const MOL_SSR = { module: 'molotov', params: { side: 'ru' }, text: 'MOL capability (A22.6)' };
const sq = (id = 'r', hex = 'yM7', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: 'ru.447', side: 'ru', hex, tags });
const ge = (hex = 'yM6', id = 'g'): PieceSpec => ({ id, def: 'ge.467', side: 'ge', hex });
const game = (pieces: PieceSpec[], o: { ssr?: unknown[]; terrain?: Record<string, unknown>; modules?: RuleModule[]; counters?: Record<string, unknown> } = {}) =>
  makeEngine({
    pieces,
    terrain: (o.terrain ?? {}) as never,
    scenario: { ...RU_VS_GE, firstSide: 'ru', ssr: (o.ssr ?? [MOL_SSR]) as never },
    modules: o.modules ?? ASL,
    startPhase: 'PFPh',
    ...(o.counters ? { counters: o.counters as never } : {}),
  });
const refusalOf = (env: ReturnType<ReturnType<typeof game>['engine']['env']>) => (d: FireDeclaration) => env.query('fire.illegal', { decl: d, mode: 'prep', side: 'ru' }, null);
const name = (id: PieceId) => id;
const entries = (g: { engine: ReturnType<typeof game>['engine']; state: GameState }, decl: FireDeclaration, selected?: PieceId[]) => {
  const env = g.engine.env(g.state);
  return molEntries(env, decl, 'prep', 'ru', refusalOf(env), name, selected ? { selected } : {});
};

describe('"Fire with a MOL" on the target hex\'s wheel (ASLRB A22.611)', () => {
  it('one unit able to throw: the entry throws with it at once, its hint the MOL Check need and what is risked', () => {
    const g = game([sq(), ge()]);
    const [fire] = entries(g, { units: ['r'], sw: [], target: 'yM6' });
    expect(fire!.label).toBe('Fire with a MOL');
    expect(fire!.disabled).toBe(false);
    expect(fire!.live.map((t) => t.unit)).toEqual(['r']);
    expect(fire!.live[0]!.decl).toEqual({ units: ['r'], sw: [], target: 'yM6', mol: 'r' });
    expect(fire!.hint).toContain('MOL Check dr ≤ 2 (+1 vs non-AFV)');
    expect(fire!.hint).toContain('a coloured 6 breaks the thrower');
  });

  it('several able to throw: the handles; a leader who cannot pass greyed with the engine\'s reason, also when only picked, not firing', () => {
    const g = game([sq(), { id: 'h', def: 'ru.247', side: 'ru', hex: 'yM7' }, { id: 'l', def: 'ru.L91', side: 'ru', hex: 'yM7' }, ge()]);
    const [fire] = entries(g, { units: ['r', 'h'], sw: [], target: 'yM6' });
    expect(fire!.live.map((t) => [t.unit, t.need])).toEqual([
      ['h', 1],
      ['r', 2],
    ]);
    expect(fire!.hint).toMatch(/^Choose the thrower on the map: h dr ≤ 1, r dr ≤ 2/);
    const hs = molHandles(fire!, name);
    expect(hs.map((h) => [h.unit, h.tag, h.disabled])).toEqual([
      ['h', 'h · dr ≤ 1', false],
      ['l', 'l · NO MOL', true],
      ['r', 'r · dr ≤ 2', false],
    ]);
    expect(hs.find((h) => h.unit === 'l')!.hint).toBe('l cannot pass the MOL Check against this target: it needs dr ≤ 0 (ASLRB A22.611)');
    // Three in one hex: spread round it, not on top of each other, and each inside the thrower's own hex (never over a
    // neighbour or the target; the hex's inradius is at least 0.43 hex heights however the map is turned).
    expect(new Set(hs.map((h) => h.angle)).size).toBe(3);
    expect(hs.every((h) => h.hex === 'yM7' && h.dist === MOL_HANDLE_DIST && h.dist < 0.43)).toBe(true);
    expect(hs.every((h) => h.angle >= 120 && h.angle <= 240)).toBe(true);
    // The HS throws alone, its own FP left out (A7.353); the squad adds its own (A22.611).
    expect(hs.find((h) => h.unit === 'h')!.decl).toEqual({ units: ['r'], sw: [], target: 'yM6', mol: 'h' });
    expect(hs.find((h) => h.unit === 'h')!.hint).toContain('his own FP left out');
    // A leader has no FP of his own to leave out.
    expect(hs.find((h) => h.unit === 'l')!.hint).not.toContain('his own FP');
  });

  it('a leader throwing alone: "the MOL alone", no own FP left out', () => {
    const g = game([{ id: 'l', def: 'ru.L81', side: 'ru', hex: 'yM7' }, { id: 't', def: 'ge.pzivf2', side: 'ge', hex: 'yM6', tags: { vca: 0, ca: 0 } }]);
    const vs = entries(g, { units: [], sw: [], target: 'yM6' }, ['l']).find((e) => e.vsVehicle === 't')!;
    expect(vs.hint).toContain('l throws: MOL Check dr ≤ 1');
    expect(vs.hint).toContain('the MOL alone (ASLRB A22.611)');
    expect(vs.hint).not.toContain('his own FP');
  });

  it('a leader picked alone is a possible thrower; one directing the FG who throws directs no more (A7.353)', () => {
    const g = game([sq(), { id: 'l', def: 'ru.L81', side: 'ru', hex: 'yM7' }, { id: 't', def: 'ge.pzivf2', side: 'ge', hex: 'yM6', tags: { vca: 0, ca: 0 } }]);
    const vs = entries(g, { units: [], sw: [], target: 'yM6' }, ['l']).find((e) => e.vsVehicle === 't')!;
    expect(vs.throwers.map((t) => t.unit)).toEqual(['l', 'r']);
    expect(vs.throwers[0]!.decl).toEqual({ units: [], sw: [], target: 'yM6', vsVehicle: 't', mol: 'l' });
    const directed = entries(g, { units: ['r'], sw: [], target: 'yM6', directors: ['l'] }).find((e) => e.vsVehicle === 't')!;
    expect(directed.throwers.find((t) => t.unit === 'l')!.decl).toEqual({ units: ['r'], sw: [], target: 'yM6', vsVehicle: 't', mol: 'l' });
  });

  it('greyed with the engine\'s reason: pinned, through an orchard hexside, beyond PBF', () => {
    const pinned = entries(game([sq('r', 'yM7', { pinned: true }), ge()]), { units: ['r'], sw: [], target: 'yM6' })[0]!;
    expect(pinned.disabled).toBe(true);
    expect(pinned.hint).toBe('A pinned unit cannot use a MOL (ASLRB A7.8)');
    const orchard = entries(game([sq(), ge()], { terrain: { yM6: { terrain: 'orchard' }, yM7: { terrain: 'orchard' } } }), { units: ['r'], sw: [], target: 'yM6' })[0]!;
    expect(orchard.hint).toBe('A MOL cannot be thrown through an orchard hexside shared by two orchard hexes (ASLRB A22.611)');
    const far = entries(game([sq('r', 'yM8'), ge()]), { units: ['r'], sw: [], target: 'yM6' })[0]!;
    expect(far.hint).toBe('A MOL is thrown only in a PBF or TPBF attack: at an ADJACENT Location or its own (ASLRB A22.611)');
  });

  it('no entry for a side without MOL capability (A22.61), nor in the Starter Kit', () => {
    expect(entries(game([sq(), ge()], { ssr: [] }), { units: ['r'], sw: [], target: 'yM6' })).toEqual([]);
    expect(entries(game([sq(), ge()], { modules: [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules] }), { units: ['r'], sw: [], target: 'yM6' })[0]!.disabled).toBe(true);
  });
});

describe('"MOL at <AFV>" with its Final TK# (ASLRB A22.612, C7.34, C7.21)', () => {
  const pz = (tags: PieceSpec['tags'] = {}, hex = 'yM6'): PieceSpec => ({ id: 'pz', def: 'ge.pzivf2', side: 'ge', hex, tags: { vca: 0, ca: 0, ...tags } });

  it('beside the AFV: TK 6, +1 CE, +1 vs the rear Target Facing; the check without "+1 vs non-AFV"', () => {
    const g = game([sq(), pz({ ce: true })]);
    const vs = entries(g, { units: ['r'], sw: [], target: 'yM6' }).find((e) => e.vsVehicle === 'pz')!;
    expect(vs.label).toBe('MOL at pz');
    // yM7 is behind a PzKpfw facing hexspine 0: its rear (C7.21), as the engine judges it from the thrower's hex.
    expect(vs.hint).toMatch(/^Final TK# 8 vs its rear Target Facing from this hex: TK 6, \+1 Crew Exposed \(ASLRB A22.612\), \+1 rear Target Facing/);
    expect(vs.hint).not.toContain('facing from the DR');
    expect(vs.hint).toContain('+1 Crew Exposed (ASLRB A22.612)');
    expect(vs.hint).toContain('MOL Check dr ≤ 3');
    expect(vs.live[0]!.decl).toEqual({ units: ['r'], sw: [], target: 'yM6', vsVehicle: 'pz', mol: 'r' });
  });

  it('from the front: no +1; the hull and turret numbers apart when the turret faces elsewhere (C3.9)', () => {
    const front = entries(game([sq('r', 'yM5'), pz()]), { units: ['r'], sw: [], target: 'yM6' }).find((e) => e.vsVehicle === 'pz')!;
    expect(front.hint).toMatch(/^Final TK# 6 vs its front Target Facing from this hex: TK 6;/);
    const env = game([sq('r', 'yM5'), pz({ ca: 3 })]).engine.env(game([sq('r', 'yM5'), pz({ ca: 3 })]).state);
    expect(molTkShown(env, 'pz', 'yM5', false).text).toBe('Final TK# 6 on a hull hit (its front Target Facing), 7 on a turret hit (its rear); hull or turret from the DR (ASLRB C3.9)');
  });

  it('from its own hex always a rear hit; a moving AFV -2 (C.8)', () => {
    const g = game([sq('r', 'yM6'), pz({ motion: true })]);
    const env = g.engine.env(g.state);
    expect(molTkShown(env, 'pz', 'yM6', true)).toMatchObject({ tk: 5, sameHex: true });
    expect(entries(g, { units: ['r'], sw: [], target: 'yM6' }).find((e) => e.vsVehicle === 'pz')!.hint).toContain('Final TK# 5 (from its own hex a rear hit');
  });

  it('"Fire with a MOL" greyed where the side sees only AFVs, pointing to "MOL at <AFV>"; offered with a "?" or a unit beside it (A22.611, A22.612)', () => {
    const only = entries(game([sq(), pz()]), { units: ['r'], sw: [], target: 'yM6' });
    expect(only[0]!).toMatchObject({ label: 'Fire with a MOL', disabled: true });
    expect(only[0]!.hint).toContain('"MOL at pz"');
    expect(only[1]!).toMatchObject({ label: 'MOL at pz', disabled: false });
    expect(entries(game([sq(), pz(), ge()]), { units: ['r'], sw: [], target: 'yM6' })[0]!.disabled).toBe(false);
    // A "?" beside the AFV, a 4-6-7 or a Dummy, as the Russian sees it: offered alike (A12.1 footnote 18).
    const ASLCZ = [...ASL, ...aslConcealmentModules];
    const counters = { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF };
    const fire = (beside: PieceSpec[]) => {
      const g = makeEngine({ pieces: [sq(), pz(), { id: 'q', def: CZ_DEF_ID, side: 'ge', hex: 'yM6' }, ...beside], scenario: { ...RU_VS_GE, firstSide: 'ru', ssr: [MOL_SSR] as never }, modules: ASLCZ, startPhase: 'PFPh', counters: counters as never, terrain: { yM6: { terrain: 'woods' } } as never });
      const e = molEntries(g.engine.env(redactState(g.engine, g.state, 'ru')), { units: ['r'], sw: [], target: 'yM6' }, 'prep', 'ru', refusalOf(g.engine.env(g.state)), name)[0]!;
      return [e.disabled, e.hint];
    };
    expect(fire([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'yM6', tags: { concealed: true } }])).toEqual(fire([{ id: 'q2', def: CZ_DEF_ID, side: 'ge', hex: 'yM6' }]));
    expect(fire([])[0]).toBe(false);
  });

  it('a wreck is no AFV target: beside enemy units it is offered only as a wreck (ASLRB D10.1)', () => {
    const labels = entries(game([sq(), ge(), pz({ wreck: true })]), { units: ['r'], sw: [], target: 'yM6' }).map((e) => e.label);
    expect(labels[0]).toBe('Fire with a MOL');
    expect(labels.slice(1).every((l) => l.startsWith('MOL at the wreck of '))).toBe(true);
  });

  it('the 5/8" "?" there: one entry, whatever is beneath (Q&A to A22.34)', () => {
    const ASLCZ = [...ASL, ...aslConcealmentModules];
    const counters = { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF };
    const labels = (beneath: PieceSpec[]) => {
      const g = makeEngine({ pieces: [sq(), { id: 'q', def: CZ5_DEF_ID, side: 'ge', hex: 'yM6' }, ...beneath], scenario: { ...RU_VS_GE, firstSide: 'ru', ssr: [MOL_SSR] as never }, modules: ASLCZ, startPhase: 'PFPh', counters: counters as never, terrain: { yM6: { terrain: 'woods' } } as never });
      const env = g.engine.env(redactState(g.engine, g.state, 'ru'));
      return molEntries(env, { units: ['r'], sw: [], target: 'yM6' }, 'prep', 'ru', refusalOf(g.engine.env(g.state)), name).map((e) => [e.label, e.vsVehicle ?? null]);
    };
    const real = labels([pz({ concealed: true })]);
    expect(real).toEqual([
      ['Fire with a MOL', null],
      ['MOL at the 5/8" "?" (an AFV, if one is there)', FT_CONCEALED_VEHICLE],
    ]);
    expect(labels([])).toEqual(real);
  });
});

describe('the Kindle composer\'s "with a MOL" note (ASLRB A22.613)', () => {
  it('the check\'s need once, then the Kindling DR with the +2; or why not', () => {
    const note = kindleMolNote(null, 1, 8, (n) => `${n}%`);
    expect(note).toBe('· Check dr ≤ 1, then DR ≥ 6 · 6%');
    expect(`with a MOL ${note}`).not.toMatch(/MOL MOL/);
    expect(kindleMolNote('cannot pass', 0, 8, String)).toBe('(cannot pass)');
  });
});

describe('the stack card\'s MOL line (ASLRB A22.611)', () => {
  it('each Personnel unit of a MOL side: its need vs a non-AFV and vs an AFV; the phase\'s check', () => {
    const g = game([sq(), sq('u', 'yM8', { molUsed: true }), { id: 'l', def: 'ru.L81', side: 'ru', hex: 'yM7' }, ge()]);
    const env = g.engine.env(g.state);
    expect(molCardLine(env, 'r')).toContain('MOL Check dr ≤ 2 vs a non-AFV, dr ≤ 3 vs an AFV');
    expect(molCardLine(env, 'l')).toContain('cannot pass vs a non-AFV, dr ≤ 1 vs an AFV');
    expect(molCardLine(env, 'u')).toContain('no other SW');
    expect(molCardLine(env, 'g')).toBeNull();
  });

  it('no MOL Check need for a unit that cannot make one now: why instead (A22.61, A7.8, A20.5, A20.551)', () => {
    const g = game([sq('b', 'yM7', { broken: true }), sq('p', 'yM8', { pinned: true }), sq('z', 'yM9', { broken: true, berserk: true }), ge()]);
    const env = g.engine.env(g.state);
    expect(molCardLine(env, 'b')).toBe('MOL (inherent SW): none while broken: only a Good Order unit uses one (ASLRB A22.61)');
    expect(molCardLine(env, 'p')).toBe('MOL (inherent SW): none while pinned (ASLRB A7.8)');
    expect(molCardLine(env, 'b')).not.toMatch(/dr ≤/);
    // A berserk unit may still throw, as the engine allows it (A22.611; Q&A to A15.42 & A22.6111).
    expect(molCardLine(env, 'z')).toContain('MOL Check dr ≤');
  });
});

describe('the To Kill toast of a FT or MOL attack on an AFV (ASLRB C7.34, C7.344, C7.5, A22.612)', () => {
  it('a MOL: every modifier, "destroys at or below", below a burning wreck, equal eliminated', () => {
    const line = flameTkDetail({ ammo: 'MOL', tk: 6, finalTk: 8, explain: [{ label: 'MOL To Kill 6' }, { label: '+1 Crew Exposed (ASLRB A22.612)' }, { label: '+1 rear Target Facing (ASLRB C7.21)' }] });
    expect(line).toBe('MOL TK 6 +1 Crew Exposed (ASLRB A22.612), +1 rear Target Facing (ASLRB C7.21) = Final TK 8 · destroys at or below 8: below a burning wreck, equal eliminated (ASLRB A22.612, C7.5)');
    expect(line).not.toContain('kills below');
  });

  it('a FT: the full ASL modifiers to the TK# and the DRM of its TK DR', () => {
    const line = flameTkDetail({ ammo: 'FT', tk: 8, finalTk: 9, explain: [{ label: 'FT To Kill 8' }, { label: '+1 rear Target Facing (ASLRB C7.21)' }], drm: 4, drmExplain: [{ label: '+2 concealed target (Case K, ASLRB C7.344)' }, { label: '+2 moving target (ASLRB C7.344)' }] });
    expect(line).toBe('Flamethrower TK 8 +1 rear Target Facing (ASLRB C7.21) = Final TK 9 · DRM +4 (+2 concealed target (Case K, ASLRB C7.344), +2 moving target (ASLRB C7.344)) · destroys at or below 9 (ASLRB C7.5)');
  });
});

describe('"MOL at the wreck of <vehicle>" where enemy units share the wreck\'s Location (ASLRB D10.1, A22.612)', () => {
  it('an entry predesignating the wreck beside the plain MOL at the units, which the engine accepts; none for a wreck alone', () => {
    const wreck: PieceSpec = { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'yM6', tags: { wreck: true } };
    const g = game([sq(), ge(), wreck]);
    const es = entries(g, { units: ['r'], sw: [], target: 'yM6' });
    const w = es.find((e) => e.label === 'MOL at the wreck of w')!;
    expect(w).toBeTruthy();
    expect(w.vsVehicle).toBe('w');
    expect(w.disabled, w.hint).toBe(false);
    expect(refusalOf(g.engine.env(g.state))(w.live[0]!.decl)).toBeNull();
    const alone = game([sq(), wreck]);
    expect(entries(alone, { units: ['r'], sw: [], target: 'yM6' }).map((e) => e.label)).not.toContain('MOL at the wreck of w');
  });
});
