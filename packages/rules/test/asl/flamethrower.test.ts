import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { T3 } from '../../src/sk3/status';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

/*
 * The full ASL Flamethrower beyond SK4 4.2 (ASLRB A22.3, A22.32, A22.34; C7.21, C7.344, C3.9, D3.2; the SW Chart's note E).
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, testFire];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, testFire];
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const illegal = (engine: Engine, s: GameState, decl: Record<string, unknown>) => engine.env(s).query('fire.illegal', { decl: { units: [], sw: ['ft'], ...decl } as never, mode: 'prep', side: 'ge' }, null);
/** German PFPh: `holder` with a FT in `from`; more pieces; terrain by hex. */
const game = (o: { holder?: string; from?: string; more: PieceSpec[]; terrain?: Record<string, Record<string, unknown>>; dice?: number[]; modules?: RuleModule[]; phase?: string; first?: string; markers?: Record<string, Record<string, unknown>> }) =>
  makeEngine({
    terrain: (o.terrain ?? {}) as never,
    pieces: [{ id: 'sq', def: o.holder ?? 'ge.228c', side: 'ge', hex: o.from ?? 'yM7' }, { id: 'ft', def: 'ge.FT', side: 'ge', heldBy: 'sq' }, ...o.more],
    scenario: { ...RU_VS_GE, firstSide: o.first ?? 'ge' },
    modules: o.modules ?? ASL,
    startPhase: o.phase ?? 'PFPh',
    ...(o.dice ? { dice: o.dice } : {}),
    ...(o.markers ? { hexMarkers: o.markers } : {}),
  });
const fire = (engine: Engine, s: GameState, decl: Record<string, unknown>) => act(engine, s, { type: 'test.fire', mode: 'prep', decl: { units: [], sw: ['ft'], target: 'yM6', ...decl } } as never);
const ru = (hex = 'yM6'): PieceSpec => ({ id: 'r', def: 'ru.447', side: 'ru', hex });
const t34 = (hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 0, ca: 0, ...tags } });

describe('A22.32: a FT and its target two levels apart', () => {
  it('an unarmored target exactly two levels higher: 12 FP at Normal Range, 6 at Long Range', () => {
    const near = game({ more: [ru()], terrain: { yM6: { terrain: 'open', elevation: 2 } }, dice: [6, 5] });
    expect(ev(fire(near.engine, near.state, {}), 'sk1.fire.attack')[0]).toMatchObject({ fp: 12 });
    const far = game({ from: 'yM8', more: [ru()], terrain: { yM6: { terrain: 'open', elevation: 2 } }, dice: [6, 5] });
    const r = fire(far.engine, far.state, {});
    expect(ev(r, 'sk1.fire.attack')[0]).toMatchObject({ fp: 6 });
    // The preview names the halving.
    expect(JSON.stringify(ev(r, 'sk1.fire.attack')[0]!['fpExplain'])).toContain('two levels higher/lower (ASLRB A22.32)');
  });

  it('its Long Range halving named as A22.1\'s, not a second Area Fire halving; the Starter Kit wording unchanged', () => {
    const far = game({ from: 'yM8', more: [ru()], dice: [6, 5] });
    const r = ev(fire(far.engine, far.state, {}), 'sk1.fire.attack')[0]!;
    expect(r).toMatchObject({ fp: 12 });
    expect(JSON.stringify(r['fpExplain'])).toContain('½ FT at Long Range: 12 FP (ASLRB A22.1)');
    expect(JSON.stringify(r['fpExplain'])).not.toContain('Area Fire');
    const sk = game({ from: 'yM8', more: [ru()], dice: [6, 5], modules: SK });
    expect(JSON.stringify(ev(fire(sk.engine, sk.state, {}), 'sk1.fire.attack')[0]!['fpExplain'])).toContain('½ long range (Area Fire)');
  });

  it('two levels lower too; one level apart is no halving', () => {
    const below = game({ more: [ru()], terrain: { yM7: { terrain: 'open', elevation: 2 } }, dice: [6, 5] });
    expect(ev(fire(below.engine, below.state, {}), 'sk1.fire.attack')[0]).toMatchObject({ fp: 12 });
    const one = game({ more: [ru()], terrain: { yM6: { terrain: 'open', elevation: 1 } }, dice: [6, 5] });
    expect(ev(fire(one.engine, one.state, {}), 'sk1.fire.attack')[0]).toMatchObject({ fp: 24 });
  });

  it('more than two levels apart: refused at the declaration (elevation is public, unlike LOS: A6.11)', () => {
    const { engine, state } = game({ more: [ru()], terrain: { yM6: { terrain: 'open', elevation: 3 } } });
    expect(illegal(engine, state, { target: 'yM6' })).toBe('A FT may never fire at a target more than two levels higher or lower than its own elevation (ASLRB A22.32)');
    expect(illegal(engine, state, { target: 'yM6', vsVehicle: undefined })).not.toBeNull();
    const at = game({ more: [t34('yM6')], terrain: { yM6: { terrain: 'open', elevation: 3 } } });
    expect(illegal(at.engine, at.state, { target: 'yM6', vsVehicle: 't34' })).toMatch(/two levels/);
  });

  it('against an AFV two levels away the To Kill attempt and the Collateral Attack keep their numbers (unarmored targets only)', () => {
    // TK 8 +1 CE; from yM7 the T-34 (VCA 0) shows its rear: +1. DR 6+5 = 11: no effect; 11 + 2 CE on the 24 column.
    const { engine, state } = game({ more: [t34('yM6', { ce: true })], terrain: { yM6: { terrain: 'open', elevation: 2 } }, dice: [6, 5, 1, 1] });
    const r = fire(engine, state, { vsVehicle: 't34' });
    expect(ev(r, 'sk3.collateral')[0]).toMatchObject({ column: 24 });
  });

  it('the Starter Kit is unchanged', () => {
    const { engine, state } = game({ modules: SK, more: [ru()], terrain: { yM6: { terrain: 'open', elevation: 3 } }, dice: [6, 5] });
    expect(illegal(engine, state, { target: 'yM6' })).toBeNull();
    expect(ev(fire(engine, state, {}), 'sk1.fire.attack')[0]).toMatchObject({ fp: 24 });
  });
});

describe('A22.3: a non-elite user takes the captured SW X# penalty, a SMC too (A1.25; SW Chart note E)', () => {
  it('a leader firing a FT: X# 8', () => {
    const lead = game({ holder: 'ge.L91', more: [ru()], dice: [4, 4] });
    expect(fire(lead.engine, lead.state, {}).state.pieces['ft']!.loc.kind).toBe('eliminated');
    const elite = game({ more: [ru()], dice: [4, 4] });
    expect(fire(elite.engine, elite.state, {}).state.pieces['ft']!.loc.kind).toBe('held');
    // The Starter Kit names non-elite MMC only (SK1 4.2).
    const sk = game({ holder: 'ge.L91', modules: SK, more: [ru()], dice: [4, 4] });
    expect(fire(sk.engine, sk.state, {}).state.pieces['ft']!.loc.kind).toBe('held');
  });

  it('with the To Kill DR as with an IFT attack (A22.5: "an Original resolution DR ≥ its X#")', () => {
    for (const holder of ['ge.467', 'ge.L91']) {
      // TK 8 (the T-34 faces the firer: VCA 3); DR 5+4 = 9: no effect; ≥ X# 8: the FT is removed (X# 10 would keep it).
      const { engine, state } = game({ holder, more: [t34('yM6', { vca: 3, ca: 3 })], dice: [5, 4] });
      const r = fire(engine, state, { vsVehicle: 't34' });
      expect(ev(r, 'sk3.toKill')[0], holder).toMatchObject({ result: 'none' });
      expect(r.state.pieces['ft']!.loc.kind, holder).toBe('eliminated');
    }
    // A non-elite MMC's IFT attack takes the -2 once, not twice: DR 7 keeps it, 8 removes it.
    const seven = game({ holder: 'ge.467', more: [ru()], dice: [4, 3] });
    expect(fire(seven.engine, seven.state, {}).state.pieces['ft']!.loc.kind).toBe('held');
  });
});

describe('the FT To Kill attempt in full ASL (C7.344, C7.21, C3.9, D3.2)', () => {
  const tkOf = (r: { events: { type: string; payload: unknown }[] }) => ev(r, 'sk3.toKill')[0]!;

  it('Case A: +1 against the rear Target Facing; the hull or turret and the facing from the TK DR as from a To Hit DR', () => {
    // From yM7, south of the T-34 in yM6 (VCA 0, TCA 0): its rear. White 5 > colored 4: a turret hit (C3.9); TK 8 +1 = 9: DR 9 kills.
    const rear = game({ more: [t34('yM6')], dice: [5, 4] });
    const r = fire(rear.engine, rear.state, { vsVehicle: 't34' });
    expect(tkOf(r)).toMatchObject({ location: 'turret', facing: 'rear', modifiedTk: 8, finalTk: 9, result: 'kill' });
    expect(JSON.stringify(tkOf(r)['explain'])).toContain('+1 rear Target Facing (ASLRB C7.21)');
    // White 4 < colored 5: the hull. The T-34 turned to face the firer (VCA 3): its front, no +1: DR 9 > TK 8.
    const front = game({ more: [t34('yM6', { vca: 3, ca: 3 })], dice: [4, 5] });
    expect(tkOf(fire(front.engine, front.state, { vsVehicle: 't34' }))).toMatchObject({ location: 'hull', facing: 'front', finalTk: 8, result: 'none' });
    // Hull facing the firer, turret turned away (TCA 0): a turret hit strikes its rear.
    const turret = game({ more: [t34('yM6', { vca: 3, ca: 0 })], dice: [5, 4] });
    expect(tkOf(fire(turret.engine, turret.state, { vsVehicle: 't34' }))).toMatchObject({ location: 'turret', facing: 'rear', finalTk: 9 });
  });

  it('D3.2: from within the AFV\'s own hex the rear, whatever its facing', () => {
    const { engine, state } = game({ from: 'yM6', more: [t34('yM6', { vca: 3, ca: 3 })], dice: [4, 5] });
    expect(tkOf(fire(engine, state, { vsVehicle: 't34' }))).toMatchObject({ facing: 'rear', finalTk: 9, result: 'kill' });
  });

  it('Case R: a LOS Hindrance is a DRM to the TK DR; the Final DR decides, an Original 12 is still a Dud', () => {
    // SMOKE in the target hex hinders the LOS into it: +2 (A24.2). TK 8 front (VCA 3); DR 4+3 = 7, +2 = 9: no effect.
    const { engine, state } = game({ more: [t34('yM6', { vca: 3, ca: 3 })], markers: { yM6: { smoke: true } }, dice: [4, 3] });
    const r = fire(engine, state, { vsVehicle: 't34' });
    expect(tkOf(r)).toMatchObject({ finalTk: 8, dr: [4, 3], drm: 2, result: 'none' });
    expect(JSON.stringify(tkOf(r)['drmExplain'])).toContain('Hindrance (Case R, ASLRB C7.344)');
    expect(r.state.pieces['t34']!.tags[T3.wreck]).toBeUndefined();
    const dud = game({ from: 'yM6', more: [t34('yM6')], dice: [6, 6] });
    expect(tkOf(fire(dud.engine, dud.state, { vsVehicle: 't34' }))).toMatchObject({ result: 'dud' });
  });

  it('a moving vehicular target: +2 (C.8); not once Immobilized (Q&A to A22.612, C.8 & C6.1)', () => {
    const moving = game({ more: [t34('yM6', { vca: 3, ca: 3, movingTarget: true })], dice: [3, 4] });
    const r = fire(moving.engine, moving.state, { vsVehicle: 't34' });
    // DR 7 +2 = 9 > TK 8.
    expect(tkOf(r)).toMatchObject({ drm: 2, result: 'none' });
    expect(JSON.stringify(tkOf(r)['drmExplain'])).toContain('+2 moving vehicular target');
    const motion = game({ more: [t34('yM6', { vca: 3, ca: 3, motion: true })], dice: [3, 4] });
    expect(tkOf(fire(motion.engine, motion.state, { vsVehicle: 't34' }))).toMatchObject({ drm: 2 });
    const immob = game({ more: [t34('yM6', { vca: 3, ca: 3, movingTarget: true, immob: true })], dice: [3, 4] });
    expect(tkOf(fire(immob.engine, immob.state, { vsVehicle: 't34' }))).toMatchObject({ result: 'kill' });
  });

  it('the Collateral Attack uses the Original DR with only the CE DRM (D.8A): no TK DRM on it', () => {
    // SMOKE +2: DR 4+4 = 8, +2 = 10 > TK 9 (front, +1 CE); the CE crew: 8 + 2 on the 24 column.
    const { engine, state } = game({ more: [t34('yM6', { vca: 3, ca: 3, ce: true })], markers: { yM6: { smoke: true } }, dice: [4, 4, 1, 1] });
    const r = fire(engine, state, { vsVehicle: 't34' });
    expect(tkOf(r)).toMatchObject({ result: 'none', drm: 2 });
    expect(ev(r, 'sk3.collateral')[0]).toMatchObject({ dr: [4, 4], drm: 2 });
  });

  it('the Starter Kit keeps the HE & Flame table as SK4 4.2 gives it: hull, side, no DRM', () => {
    const { engine, state } = game({ modules: SK, more: [t34('yM6', { movingTarget: true })], markers: { yM6: { smoke: true } }, dice: [5, 4] });
    const r = fire(engine, state, { vsVehicle: 't34' });
    expect(tkOf(r)).toMatchObject({ location: 'hull', facing: 'side', finalTk: 8, result: 'none' });
    expect(tkOf(r)['drm']).toBeUndefined();
    expect(r.events.find((e) => e.type === 'dice.rolled')?.payload).toMatchObject({ label: 'FT To Kill t34 (TK 8)' });
  });
});

describe('across turns', () => {
  function playUntil(engine: Engine, state: GameState, until: (s: GameState) => boolean, steps = 300): GameState {
    let s = state;
    for (let i = 0; i < steps && !until(s); i++) {
      const d = engine.currentDecision(s)!;
      const options = engine.legalActions(s, d.owner);
      s = engine.submit(s, options.find((x) => x.type === 'endPhase') ?? options.find((x) => x.type === 'defPass') ?? options.find((x) => x.type === 'move.end') ?? options[0]!).state;
    }
    return s;
  }

  it('a To Kill attempt with its DRM that fails: the T-34 may move in the Russian MPh; next German turn the FT attempts again', () => {
    // SMOKE +2 in the target hex: DR 4+4 = 8, +2 = 10 > TK 8 (front).
    const { engine, state } = game({ more: [t34('yM6', { vca: 3, ca: 3 })], markers: { yM6: { smoke: true } }, dice: [4, 4, ...Array(200).fill(3)] });
    const r = fire(engine, state, { vsVehicle: 't34' });
    expect(ev(r, 'sk3.toKill')[0]).toMatchObject({ result: 'none', drm: 2 });
    const ruMph = playUntil(engine, r.state, (s) => s.attacker === 'ru' && s.phase === 'MPh');
    expect([ruMph.attacker, ruMph.phase]).toEqual(['ru', 'MPh']);
    expect(engine.legalActions(ruMph, 'ru').some((a) => a.type === 'vmove.start' && a['vehicle'] === 't34')).toBe(true);
    const next = playUntil(engine, ruMph, (s) => s.attacker === 'ge' && s.phase === 'PFPh');
    expect([next.attacker, next.phase]).toEqual(['ge', 'PFPh']);
    expect([next.pieces['ft']!.tags['fire'], next.pieces['sq']!.tags['ftDcUsed']]).toEqual([undefined, undefined]);
    expect(illegal(engine, next, { target: 'yM6', vsVehicle: 't34' })).toBeNull();
  });
});
