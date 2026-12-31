import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, laneHindrances, piecesModule, turnModule, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { placeBlaze } from '../../src/asl/fire';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * D10.41 "Any wreck in a terrain Blaze is removed", burning or not (B25.14 for the burning one); an Abandoned vehicle is no
 * wreck and stays. D10.3 EXC Fire Lane: an AFV or a wreck is a Fire Lane "Hard" Hindrance (A9.222), and a burning wreck's
 * counter still hinders a Fire Lane though its smoke stands for it on any other LOS.
 */

const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const TERRAIN: Record<string, HexTerrainSpec> = { uM4: { terrain: 'woods' }, uK5: { terrain: 'open' }, uK6: { terrain: 'open' }, uK7: { terrain: 'open' }, uK8: { terrain: 'open' }, uK9: { terrain: 'open' } };
const testBlaze: RuleModule = {
  id: 'test.wreckRemoval',
  install(r) {
    r.action<Action & { type: 'test.blaze'; loc: string }>({
      type: 'test.blaze',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        placeBlaze(ctx, a.loc, { kindledBy: null, source: 'ssr', since: { turn: 0, attacker: 'ru' } });
      },
    });
  },
};
const scenario = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], month: 8, ec: 'moderate', weather: { wind: { from: 'W', force: 'calm' } } } as unknown as Partial<ScenarioDef>;
const game = (pieces: PieceSpec[], startPhase = 'PFPh') => makeEngine({ board: 'u', terrain: TERRAIN, scenario, modules: ASL, extra: [testBlaze], pieces, startPhase });
const SQUADS: PieceSpec[] = [
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uK5' },
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK9' },
];

describe('D10.41 a terrain Blaze removes every wreck in it', () => {
  it('woods kindle to a Blaze: the non-burning wreck in them is removed (no CVP), with its cover and Hindrance; the Abandoned tank stays', () => {
    const { engine, state } = game([
      ...SQUADS,
      { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'uM4', tags: { vca: 0, ca: 0, wreck: true } },
      { id: 'a', def: 'ru.T34M43', side: 'ru', hex: 'uM4', tags: { vca: 0, ca: 0, abandoned: true } },
    ]);
    const r = act(engine, state, { type: 'test.blaze', loc: 'uM4' });
    expect(r.events.find((e) => e.type === 'asl.wreck.blazeGone')?.payload).toMatchObject({ wreck: 'w', burning: false });
    expect(r.state.pieces['w']!.loc.kind).toBe('eliminated');
    expect(r.state.pieces['a']!.loc.kind).toBe('hex');
    const elim = r.events.find((e) => e.type === 'piece.eliminated' && (e.payload as { id: string }).id === 'w')!.payload as { reason: string; cvp: { vp: number } };
    expect(elim.reason).toMatch(/D10\.41/);
    expect(elim.cvp.vp).toBe(0);
  });

  it('a wreck in another hex is untouched; the removed wreck is still gone in the next Player Turn', () => {
    const { engine, state } = game([...SQUADS, { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'uM4', tags: { vca: 0, ca: 0, wreck: true } }, { id: 'w2', def: 'ge.pzivf2', side: 'ge', hex: 'uK7', tags: { vca: 0, ca: 0, wreck: true } }]);
    let s = act(engine, state, { type: 'test.blaze', loc: 'uM4' }).state;
    expect(s.pieces['w2']!.loc.kind).toBe('hex');
    for (let i = 0; i < 400 && !(s.attacker === 'ru' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'blaze.stay') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'cc.declare' && (x['attacks'] as unknown[]).length === 0) ?? legal[0]!;
      s = act(engine, s, a).state;
    }
    expect(s.attacker).toBe('ru');
    expect(s.pieces['w']!.loc.kind).toBe('eliminated');
    expect(s.pieces['w2']!.loc.kind).toBe('hex');
  });
});

describe('D10.3 EXC Fire Lane', () => {
  const lane = (engine: Engine, s: GameState) => laneHindrances(engine.env(s), { from: 'uK5' }, 'uK9');
  it('a wreck or an AFV between the MG and the Location hinders a Fire Lane +1 (A9.222 Hard Hindrance)', () => {
    const w = game([...SQUADS, { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'uK7', tags: { vca: 0, ca: 0, wreck: true } }]);
    expect(lane(w.engine, w.state)).toEqual([{ terrain: 'wreck', drm: 1 }]);
  });
  it('a burning wreck\'s counter still hinders a Fire Lane, though on any other LOS its smoke replaces it', () => {
    const b = game([...SQUADS, { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'uK7', tags: { vca: 0, ca: 0, wreck: true, burning: true, burningSince: '0:ru' } }]);
    expect(lane(b.engine, b.state)).toEqual([{ terrain: 'wreck', drm: 1 }]);
    const t = b.engine.env(b.state).query('los.trace', { from: 'uK5', to: 'uK9' }, { clear: true, hindrance: 0, parts: [] });
    expect(t.parts.map((p) => p.label)).toEqual(['+2 burning wreck (smoke)']);
  });
});
