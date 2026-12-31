import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type FireAttackCtx, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The AFV/wreck +1 TEM in full ASL (ASLRB D9.3, D10.3): an Abandoned enemy AFV gives it; none against fire from within the
 * same Location; a unit leaving a moving AFV has it at once (D9.3 EXC); a burning wreck gives none, except in Heavy Winds
 * (Q&A [K33-ML] to D9.3). The Starter Kit's wreck or friendly AFV (SK4 7.4) is unchanged.
 */

const FULL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const OPEN: Record<string, HexTerrainSpec> = Object.fromEntries(['uK4', 'uK5', 'uK6', 'uK7', 'uK8'].map((h) => [h, { terrain: 'open' }]));
const scenario = (wind?: Record<string, unknown>): Partial<ScenarioDef> =>
  ({ firstSide: 'ru', sides: [{ side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }], ...(wind ? { weather: { wind } } : {}) }) as Partial<ScenarioDef>;

function bed(pieces: PieceSpec[], opts: { modules?: RuleModule[]; phase?: string; wind?: Record<string, unknown> } = {}) {
  return makeEngine({ board: 'u', terrain: OPEN, scenario: scenario(opts.wind), modules: opts.modules ?? FULL, startPhase: opts.phase ?? 'PFPh', pieces });
}
/** The +1 cover label of the Russian attack from `from` on unit `unit` in `target`. */
function cover(engine: Engine, s: GameState, unit: string, target: string, firer: string, from: string): boolean {
  const attack: FireAttackCtx = { mode: 'prep', side: 'ru', target, parts: [{ piece: firer, firer, kind: 'inherent', hex: from, range: 4, dist: 1 }], targets: [unit], hindrance: 0 };
  const res = engine.env(s).explain('fire.unitDrm', { attack, unit }, 0);
  return res.trace.some((t) => !t.suppressedBy && t.label === '+1 behind a vehicle or wreck' && t.before !== t.after);
}
const T34 = (tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uK7', tags: { vca: 0, ca: 0, ...tags } });
const GE = (tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 'g', def: 'ge.467', side: 'ge', hex: 'uK7', tags });
const RU: PieceSpec = { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK6' };

describe('D9.3 cover cases', () => {
  it('Germans beside an Abandoned Russian T-34 get +1; not beside a manned one; the Starter Kit has no Abandoned AFV to give it', () => {
    const ab = bed([T34({ abandoned: true }), GE(), RU]);
    expect(cover(ab.engine, ab.state, 'g', 'uK7', 'r', 'uK6')).toBe(true);
    const manned = bed([T34(), GE(), RU]);
    expect(cover(manned.engine, manned.state, 'g', 'uK7', 'r', 'uK6')).toBe(false);
  });

  it('no +1 against fire from within that same Location; the Starter Kit keeps it (SK4 7.4)', () => {
    const wreck: PieceSpec = { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'uK7', tags: { vca: 0, ca: 0, wreck: true } };
    const inHex: PieceSpec = { id: 'r', def: 'ru.447', side: 'ru', hex: 'uK7' };
    const full = bed([wreck, GE(), inHex]);
    expect(cover(full.engine, full.state, 'g', 'uK7', 'r', 'uK7')).toBe(false);
    const fromNext = bed([wreck, GE(), RU]);
    expect(cover(fromNext.engine, fromNext.state, 'g', 'uK7', 'r', 'uK6')).toBe(true);
    const sk = bed([wreck, GE(), inHex], { modules: SK });
    expect(cover(sk.engine, sk.state, 'g', 'uK7', 'r', 'uK7')).toBe(true);
  });

  it('a crew that bailed out of its moving tank\'s wreck this phase has the +1 though the wreck is a Moving Target (D9.3 EXC); others do not', () => {
    // The Russian Player Turn's DFPh: the German tank wrecked in its MPh stays a moving wreck until after the AFPh.
    const wreck: PieceSpec = { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'uK7', tags: { vca: 0, ca: 0, wreck: true, movingTarget: true } };
    const g = bed([wreck, { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uK7', tags: { bailedOut: '1:ru:DFPh' } }, GE(), RU], { phase: 'DFPh' });
    expect(cover(g.engine, g.state, 'c', 'uK7', 'r', 'uK6')).toBe(true);
    expect(cover(g.engine, g.state, 'g', 'uK7', 'r', 'uK6')).toBe(false);
  });

  it('a burning wreck gives no +1 (D10.3), but does in Heavy Winds', () => {
    const burning: PieceSpec = { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'uK7', tags: { vca: 0, ca: 0, wreck: true, burning: true } };
    const calm = bed([burning, GE(), RU]);
    expect(cover(calm.engine, calm.state, 'g', 'uK7', 'r', 'uK6')).toBe(false);
    const heavy = bed([burning, GE(), RU], { wind: { from: 'W', force: 'heavy', dir: 0 } });
    expect(heavy.engine.env(heavy.state).query('weather.heavyWinds', { hex: 'uK7' }, false)).toBe(true);
    expect(cover(heavy.engine, heavy.state, 'g', 'uK7', 'r', 'uK6')).toBe(true);
  });

  it('into the next Player Turn: the bailed-out record is gone, the stopped wreck shelters the crew as usual, and the squad fires', () => {
    const wreck: PieceSpec = { id: 'w', def: 'ge.pzivf2', side: 'ge', hex: 'uK7', tags: { vca: 0, ca: 0, wreck: true, movingTarget: true } };
    const { engine, state } = bed([wreck, { id: 'c', def: 'ge.228c', side: 'ge', hex: 'uK7', tags: { bailedOut: '1:ru:DFPh' } }, GE(), { ...RU, hex: 'uK4' }], { phase: 'DFPh' });
    let s = state;
    for (let i = 0; i < 400 && !(s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s)!;
      const legal = engine.legalActions(s, d.owner);
      const a = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'cc.declare' && (x['attacks'] as unknown[]).length === 0) ?? legal[0]!;
      s = act(engine, s, a).state;
    }
    expect(s.attacker).toBe('ge');
    expect(s.pieces['c']!.tags['bailedOut']).toBeUndefined();
    expect(s.pieces['w']!.tags['movingTarget']).toBeUndefined();
    expect(cover(engine, s, 'c', 'uK7', 'r', 'uK4')).toBe(true);
    const d = engine.currentDecision(s)!;
    expect(engine.validate(s, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uK4' }, side: 'ge', decisionId: d.id } as never)).toBeNull();
  });
});
