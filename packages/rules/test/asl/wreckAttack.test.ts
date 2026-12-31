import { describe, expect, it } from 'vitest';
import type { Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, inCoveredArc, nearestSpine, piecesModule, shotOutlook, statics, turnModule, type CounterDef, type FireAttackCtx, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { COUNTERS, TABLES, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Attacking a wreck (ASLRB D10.1): either side may fire at a non-burning wreck as if it were still the original vehicle, its
 * TCA along its VCA; only a burn (a kill ≤ half the Final TK#, C7.6) has an effect, which takes away its +1 TEM and its
 * Hindrance for the smoke of its Blaze (D10.3, B25.14). The Starter Kit never aims at a wreck (SK4 3.2.4).
 */

const FULL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const GE_RU: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
// The AT Gun's AP To Kill number is 20: against the T-34's front hull (11) the Final TK# is 9, so a TK DR ≤ 4 burns.
const tables = { toKill: ((def, ammo, range) => (def.type === 'AT' && ammo === 'AP' ? 20 : TABLES.toKill(def, ammo, range))) as typeof TABLES.toKill };
const counters: Record<string, CounterDef> = { 'ru.T34M43': { ...COUNTERS['ru.T34M43']!, cs: 5 } as CounterDef };
const ev = (events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);

function bed(dice: number[], wreck: PieceSpec, more: PieceSpec[] = [], modules = FULL) {
  const pieces = (ca: number): PieceSpec[] => [{ id: 'c', def: 'ge.228c', side: 'ge', hex: 'uK5' }, { id: 'at', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca } }, wreck, ...more];
  const opts = { board: 'u', scenario: GE_RU, modules, tables, startPhase: 'PFPh', counters };
  const probe = makeEngine({ ...opts, pieces: pieces(0) });
  const map = statics(probe.engine.env(probe.state)).map;
  const spine = inCoveredArc(map.hex('uK5')!.cube, 0, map.hex('uK8')!.cube) ? 0 : nearestSpine(map.hex('uK5')!.cube, 0, map.hex('uK8')!.cube)!;
  return makeEngine({ ...opts, dice, pieces: pieces(spine) });
}
const shot = { weapon: 'at', target: 'uK8', targetType: 'VTT', ammo: 'AP' };
const t34Wreck = (side = 'ru', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 'w', def: 'ru.T34M43', side, hex: 'uK8', tags: { vca: 0, ca: 0, wreck: true, ...tags } });

describe('D10.1 a wreck as a target', () => {
  it('a German AT Gun fires AP at a Russian T-34 wreck: To Kill as the T-34 against its front hull; a TK DR ≤ half the Final TK# sets it burning', () => {
    // To Hit 2+3 (hull), TK 1+2 = 3 ≤ 9/2.
    const { engine, state } = bed([2, 3, 1, 2], t34Wreck());
    const r = act(engine, state, { type: 'fire.ordnance', shot });
    expect(ev(r.events, 'asl.wreck.attacked')[0]).toMatchObject({ wreck: 'w', location: 'hull', facing: 'front', af: 11, finalTk: 9, dr: [1, 2], burning: true });
    expect(r.state.pieces['w']!.tags['burning']).toBe(true);
    expect(ev(r.events, 'asl.wreck.burning')).toHaveLength(1);
    // Its cover and Hindrance are gone: the smoke of its Blaze hinders instead.
    const t = engine.env(r.state).query('los.trace', { from: 'uK5', to: 'uK9' }, { clear: true, hindrance: 0, parts: [] });
    expect(t.parts.map((p) => p.label)).toContain('+2 burning wreck (smoke)');
  });

  it('a kill above half the Final TK# or any lesser result does nothing to it', () => {
    const { engine, state } = bed([2, 3, 3, 3], t34Wreck());
    const r = act(engine, state, { type: 'fire.ordnance', shot });
    expect(ev(r.events, 'asl.wreck.attacked')[0]).toMatchObject({ dr: [3, 3], burning: false });
    expect(r.state.pieces['w']!.tags['burning']).toBeUndefined();
    expect(ev(r.events, 'sk3.toKill')).toHaveLength(0);
    expect(ev(r.events, 'asl.vehicle.immobilizationTc')).toHaveLength(0);
  });

  it('C6.2: no Case K +2 at a wreck: it is a seen counter, not a hidden or concealed target; the preview reads it as a wreck', () => {
    const { engine, state } = bed([2, 3, 3, 3], t34Wreck());
    const env = engine.env(state);
    const out = shotOutlook(env, shot as never, 'prep' as never, 'ge');
    expect(out.parts.join(' · ')).not.toMatch(/no known enemy/);
    expect(out.tk).toMatchObject({ wreck: true });
    const r = act(engine, state, { type: 'fire.ordnance', shot });
    expect(JSON.stringify(r.events)).not.toMatch(/no known enemy/);
  });

  it('either side may fire at it: the Germans burn their own PzKpfw wreck to deny its cover', () => {
    const own: PieceSpec = { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'uK8', tags: { vca: 3, ca: 3, wreck: true } };
    const { engine, state } = bed([2, 3, 1, 1], own);
    const r = act(engine, state, { type: 'fire.ordnance', shot });
    expect(ev(r.events, 'asl.wreck.attacked')[0]).toMatchObject({ wreck: 'w', burning: true });
  });

  it('with a live Russian tank in the Location too, the shot names which it aims at (A5.2)', () => {
    const live: PieceSpec = { id: 't', def: 'ru.T34M43', side: 'ru', hex: 'uK8', tags: { vca: 0, ca: 0 } };
    const { engine, state } = bed([2, 3, 1, 2], t34Wreck(), [live]);
    const d = engine.currentDecision(state)!;
    expect(engine.validate(state, { type: 'fire.ordnance', shot, side: 'ge', decisionId: d.id } as never)).toMatch(/name the one/);
    const r = act(engine, state, { type: 'fire.ordnance', shot: { ...shot, targetUnit: 'w' } });
    expect(ev(r.events, 'asl.wreck.attacked')[0]).toMatchObject({ wreck: 'w' });
    expect(r.state.pieces['t']!.tags['wreck']).toBeUndefined();
  });

  it('a burning wreck is no target; nor is any wreck in the Starter Kit', () => {
    const burning = bed([2, 3, 1, 2], t34Wreck('ru', { burning: true }));
    const d = burning.engine.currentDecision(burning.state)!;
    expect(burning.engine.validate(burning.state, { type: 'fire.ordnance', shot, side: 'ge', decisionId: d.id } as never)).toMatch(/No enemy vehicle|wreck/);
    const sk = bed([2, 3, 1, 2], t34Wreck(), [], SK);
    const d2 = sk.engine.currentDecision(sk.state)!;
    expect(sk.engine.validate(sk.state, { type: 'fire.ordnance', shot, side: 'ge', decisionId: d2.id } as never)).toMatch(/No enemy vehicle there/);
  });

  it('a wreck keeps its VCA, and its TCA is the same as the VCA (the turret is turned along the hull as it is wrecked)', () => {
    // A live T-34 with its turret turned two hexspines: AP 1+1 kills it (not burning: Original 2 ≤ 4 burns, so use 4+1).
    const tank: PieceSpec = { id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'uK8', tags: { vca: 0, ca: 2 } };
    const { engine, state } = bed([2, 3, 4, 1, 6, 6, 6, 6], tank);
    const r = act(engine, state, { type: 'fire.ordnance', shot });
    expect(r.state.pieces['w']!.tags['wreck']).toBe(true);
    expect(r.state.pieces['w']!.tags['ca']).toBe(0);
    expect(r.state.pieces['w']!.tags['vca']).toBe(0);
  });

  it('into the next Player Turn the burning wreck still burns and still gives no +1 TEM', () => {
    const { engine, state } = bed([2, 3, 1, 2, ...Array(60).fill(4)], t34Wreck(), [{ id: 'q', def: 'ru.447', side: 'ru', hex: 'uK8' }]);
    let s = act(engine, state, { type: 'fire.ordnance', shot }).state;
    for (let i = 0; i < 400 && !(s.attacker === 'ru' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'cc.declare' && (x['attacks'] as unknown[]).length === 0) ?? legal[0]!;
      s = act(engine, s, a).state;
    }
    expect(s.attacker).toBe('ru');
    expect(s.pieces['w']!.tags['burning']).toBe(true);
    const attack: FireAttackCtx = { mode: 'first', side: 'ge', target: 'uK8', parts: [{ piece: 'c', firer: 'c', kind: 'inherent', hex: 'uK5', range: 2, dist: 3 }], targets: ['q'], hindrance: 0 };
    const labels = engine.env(s).explain('fire.unitDrm', { attack, unit: 'q' }, 0).trace.filter((t) => !t.suppressedBy && t.before !== t.after).map((t) => t.label);
    expect(labels).not.toContain('+1 behind a vehicle or wreck');
  });
});
