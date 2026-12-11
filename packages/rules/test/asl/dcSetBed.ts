import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, fortCounters, piecesModule, placeSetDcs, setDcSsrModule, splitSquad, turnModule, type FortPlacement, type HexTerrainSpec, type SetDcPlacement } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * The test bed of the Set DC tests (ASLRB A23.7, A23.72): board u, uK5 a two-level stone building, uL5 woods, the rest Open
 * Ground; a DC counter for the Russians; test actions that place Wire, move, tag, split, replace or eliminate a piece, and
 * push a setup decision.
 */

export const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
export const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const RU_DC = { 'ru.DC': { id: 'ru.DC', nationality: 'ru', kind: 'sw', type: 'DC', fp: 30, range: 1, pp: 1, x: 12 } } as never;
const TERRAIN: Record<string, HexTerrainSpec> = {
  uK5: { terrain: 'building-stone', buildingId: 'u-B16', building: { upper: 1, stairwell: 'inherent' }, obstacleHeight: 1.5 },
  uL5: { terrain: 'woods' },
};

const testModule: RuleModule = {
  id: 'test.dcSet',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase', 'setup', 'firstFire'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
      },
    });
    r.action<Action & { id: string; hex: string; wire?: 'on' | 'beneath'; sub?: 'pb'; level?: number }>({
      type: 'test.teleport',
      decisionKinds: ['phase', 'setup'],
      resolve(ctx, a) {
        ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex, ...(a.level ? { level: a.level } : {}), ...(a.sub ? { sub: a.sub } : {}), ...(a.wire ? { pos: { wire: a.wire } } : {}) } });
      },
    });
    r.action<Action & { id: string; tags: Record<string, never> }>({
      type: 'test.tag',
      decisionKinds: ['phase', 'firstFire'],
      resolve(ctx, a) {
        ctx.emit('piece.tagged', { id: a.id, tags: a.tags });
      },
    });
    r.action<Action & { squad: string; second: string }>({
      type: 'test.split',
      decisionKinds: ['phase', 'setup'],
      resolve(ctx, a) {
        splitSquad(ctx, a.squad, a.second);
      },
    });
    r.action<Action & { id: string; defId: string; reason: string }>({
      type: 'test.replace',
      decisionKinds: ['phase', 'setup'],
      resolve(ctx, a) {
        ctx.emit('piece.replaced', { id: a.id, defId: a.defId, reason: a.reason });
      },
    });
    r.action<Action & { id: string }>({
      type: 'test.eliminate',
      decisionKinds: ['phase', 'setup'],
      resolve(ctx, a) {
        ctx.emit('piece.eliminated', { id: a.id, reason: 'test' });
      },
    });
    // The special rule's placement, made from a phase decision (the real action answers the setup decision).
    r.action<Action & { owner: string; placements: SetDcPlacement[] }>({
      type: 'test.setDcPlace',
      decisionKinds: ['phase', 'setup', 'firstFire'],
      resolve(ctx, a) {
        placeSetDcs(ctx, a.owner, a.placements);
      },
    });
    r.action<Action & { owner: string }>({
      type: 'test.setupDecision',
      decisionKinds: ['phase', 'setup'],
      resolve(ctx, a) {
        ctx.pushDecision({ kind: 'setup', owner: a.owner, deadlineClass: 'turn', data: { stage: 'first' } });
      },
    });
  },
};

interface Opts {
  pieces: PieceSpec[];
  dice?: number[];
  phase?: string;
  first?: 'ge' | 'ru';
  modules?: RuleModule[];
  concealment?: boolean;
  ssr?: Record<string, unknown>[];
  forces?: unknown[];
}
export function game(o: Opts) {
  return makeEngine({
    board: 'u',
    terrain: TERRAIN,
    scenario: { ...RU_VS_GE, firstSide: o.first ?? 'ru', ...(o.ssr ? { ssr: o.ssr as never } : {}), ...(o.forces ? { forces: o.forces as never } : {}) },
    modules: o.modules ?? (o.concealment ? [...ASL, ...aslConcealmentModules] : ASL),
    counters: { [CZ_DEF_ID]: CZ_DEF, ...(RU_DC as object) } as never,
    extra: [testModule, ...(o.ssr ? [setDcSsrModule] : [])],
    pieces: o.pieces,
    startPhase: o.phase ?? 'MPh',
    dice: [...(o.dice ?? []), ...Array(80).fill(3)],
  });
}
export const ge = (id: string, hex: string, def = 'ge.467', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def, side: 'ge', hex, tags });
export const ru = (id: string, hex: string, def = 'ru.447', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def, side: 'ru', hex, tags });
export const dc = (id: string, by: string): PieceSpec => ({ id, def: 'ru.DC', side: 'ru', heldBy: by });
export const ev = (events: LoggedEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
export const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.validate(s, { side: d.owner, decisionId: d.id, ...a } as Action);
};
export const setDc = (engine: Engine, s: GameState, setter: string, dcId: string, leader?: string) => act(engine, s, { type: 'move.setDc', setter, dc: dcId, ...(leader ? { leader } : {}) });
/** The German passes every Defensive First Fire chance. */
export function passAll<T extends { state: GameState; events: LoggedEvent[] }>(engine: Engine, t: T): T {
  let out = t;
  for (let i = 0; i < 20 && engine.currentDecision(out.state)?.kind === 'firstFire'; i++) {
    const n = act(engine, out.state, { type: 'defPass' });
    out = { ...out, state: n.state, events: [...out.events, ...n.events] };
  }
  return out;
}
export const FAR: PieceSpec[] = [{ id: 'gfar', def: 'ge.467', side: 'ge' }];

