import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, fortifiedModule, piecesModule, turnModule, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';
import { testFire } from './helpers';

/*
 * The ground the Search and Mopping Up tests stand on: a stretch of board u laid out as the TB16 test bed has it. I3-I5 is a
 * three-hex Two Story House (u-B11), P2-P3 a two-hex one (u-B27), P5 a Single Story House, P4 and Q3 orchards, S3 woods;
 * K1-K5 a five-hex house (u-B99) for the two-hex reach; everything else Open Ground.
 */
export const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testFire];
const house = (id: string): HexTerrainSpec => ({ terrain: 'building-stone', buildingId: id, building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 });
export const GROUND: Record<string, HexTerrainSpec> = {
  uI3: house('u-B11'),
  uI4: house('u-B11'),
  uI5: house('u-B11'),
  uP2: house('u-B27'),
  uP3: house('u-B27'),
  uP5: { terrain: 'building-wood', buildingId: 'u-B28' },
  uP4: { terrain: 'orchard' },
  uQ3: { terrain: 'orchard' },
  uS3: { terrain: 'woods' },
  uK1: house('u-B99'),
  uK2: house('u-B99'),
  uK3: house('u-B99'),
  uK4: house('u-B99'),
  uK5: house('u-B99'),
};
export const cz = (id: string, side: string, hex: string, level?: number): PieceSpec => ({ id, def: CZ_DEF_ID, side, hex, ...(level ? { level } : {}) });

export function bed(pieces: PieceSpec[], opts: { phase?: string; first?: string; dice?: number[]; ssr?: ScenarioDef['ssr']; terrain?: Record<string, HexTerrainSpec> } = {}) {
  return makeEngine({
    board: 'u',
    scenario: {
      firstSide: opts.first ?? 'ge',
      sides: [
        { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 },
        { side: 'ge', name: 'German', nationality: 'ge', elr: 3 },
      ],
      ...(opts.ssr ? { ssr: opts.ssr } : {}),
    },
    modules: ASL,
    // The Fortified Building special rule's module, as a card that has it installs it.
    ...(opts.ssr?.some((r) => r.module === 'fortified-buildings') ? { extra: [fortifiedModule] } : {}),
    startPhase: opts.phase ?? 'MPh',
    counters: { [CZ_DEF_ID]: CZ_DEF },
    terrain: { ...GROUND, ...(opts.terrain ?? {}) },
    pieces,
    ...(opts.dice ? { dice: opts.dice } : {}),
  });
}

export type Step = { state: GameState; events: LoggedEvent[] };
/** Submit `a` as the owner of the current decision. */
export function play(engine: Engine, s: GameState, a: Record<string, unknown>): Step {
  const d = engine.currentDecision(s);
  if (!d) throw new Error('no decision');
  const full = { side: d.owner, decisionId: d.id, ...a } as Action;
  const why = engine.validate(s, full);
  if (why) throw new Error(`${a['type']} refused: ${why}`);
  const t = engine.submit(s, full);
  return { state: t.state, events: t.events as LoggedEvent[] };
}
/** Why `a` is refused now, as the owner of the current decision. */
export function why(engine: Engine, s: GameState, a: Record<string, unknown>): string | null {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
}
export const of = (t: { events: LoggedEvent[] }, type: string) => t.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
/** Answer every window with its fallback and every First Fire with a pass, until `kind` (or a phase decision) is up. */
export function settle(engine: Engine, s0: GameState, until = 'phase', answer: (d: { kind: string; data?: Record<string, unknown> }) => Record<string, unknown> | null = () => null): Step {
  let s = s0;
  const events: LoggedEvent[] = [];
  for (let i = 0; i < 50; i++) {
    const d = engine.currentDecision(s);
    if (!d || d.kind === until) break;
    const first = (type: string) => {
      const l = engine.legalActions(s, d.owner).find((x) => x.type === type);
      if (!l) return null;
      const { side: _s, decisionId: _d, ...rest } = l;
      void _s;
      void _d;
      return rest;
    };
    const a =
      answer(d as never) ??
      (d.kind === 'asl.cz.window' ? { type: 'cz.window', choice: (d.data as { fallback: unknown }).fallback } : d.kind === 'firstFire' ? { type: 'defPass' } : d.kind === 'searchHexes' ? first('search.hexes') : d.kind === 'mopUpGuard' ? first('mopUp.guard') : null);
    if (!a) break;
    const t = play(engine, s, a);
    s = t.state;
    events.push(...t.events);
  }
  return { state: s, events };
}
