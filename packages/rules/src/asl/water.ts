import type { Action, Ctx, HexId, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { PHASE_DECISION, askPhaseOwner } from '../common/turn';
import { phaseOwner } from '../sk1/firePhases';
import { hexOfLoc } from '../common/location';
import { statics } from '../common/pieces';
import { mod6, sideToward } from '../common/hexCorners';
import { terrainOf } from '../sk1/terrain';
import { weatherOf } from '../sk1/weather';
import { hexName } from '../labels';

/*
 * Water Obstacles (ASLRB B21): ponds, rivers, canals and lakes.
 *
 * - The terrain (`TerrainDef.waterObstacle`, Terrain Chart row 21) is one level beneath the surrounding terrain (B21.2: the
 *   map sets the hex's level), Open Ground for TEM and rout where a LOS reaches it (B21.3), and costs no MF any unit could
 *   pay (B21.4): only a bridge, boat or amphibian enters it (`vehicle.waterEntry`), or Infantry/Cavalry fording a fordable
 *   river (B21.41, `asl/fording.ts`). Swimming (E6) and boats (E5) are not built.
 * - Each refusal names its rule: movement (B21.4), rout (A10.51), vehicles (B21.4 unless amphibious), Bypass along a
 *   water hexside (A4.3).
 * - The scenario's `water` SSR (`WaterParams`) states what the map cannot: a river's Current (B21.121) and depth (B21.122),
 *   a pond defined fordable (B21.13: only so do wrecks appear in it), frigid water, and ice in a scenario that is
 *   sub-zero without snow on the ground (B21.6).
 * - Ice (B21.6): every Water Obstacle except an ocean freezes in sub-zero temperature: Ground or Deep Snow (E3.722) or the
 *   SSR's `ice`. Frozen, the hex is Open Ground for all purposes (`hex.terrain` reads it as `open`; it stays at its level)
 *   until an HE KIA or a collapse breaks its ice (`asl/ice.ts`, the `asl.ice` record).
 */

export const WATER_MODULE = 'water';
/** The lasting record of broken ice (ASLRB B21.6): the hexes broken, the Weight Limit reached so far, a collapse weight. */
export const ICE_EXT = 'asl.ice';

export interface IceState {
  broken: HexId[];
  /** The highest weight (tons) sustained by any ice hex so far (B21.6, B6.42); five tons before any check. */
  limit: number;
  /** The weight at which the ice once collapsed: every later vehicle at least that heavy venturing onto ice is lost. */
  collapsedAt?: number;
}

/** Current force (ASLRB B21.121). */
export type CurrentForce = 'slow' | 'moderate' | 'heavy';

export interface WaterParams {
  /** The hexes it governs; every Water Obstacle hex when absent. */
  hexes?: HexId[];
  /** A river's Current (B21.121): `dir` the hexside (as `sideToward` numbers it) the water flows out through. */
  current?: { dir: number; force: CurrentForce };
  /** A river's depth (B21.122): deep when unstated. */
  depth?: 'fordable' | 'deep' | 'flooded';
  /** A pond defined fordable (B21.13): wrecks appear in it. */
  fordable?: true;
  /** Frigid water (B21.41: no fording). */
  frigid?: true;
  /** Ice by SSR (sub-zero temperature without snow on the ground, B21.6); `false`: never frozen. */
  ice?: boolean;
}

declare module '@asl/engine' {
  interface QueryCatalog {
    /** Whether `vehicle` may enter the Water Obstacle `hex` (ASLRB B21.4: an amphibian; D16). None may by default. */
    'vehicle.waterEntry': { ctx: { vehicle: PieceId; hex: HexId }; value: boolean };
  }
}

/** The scenario's `water` SSRs. */
export const waterParams = (env: QueryEnv): WaterParams[] =>
  statics(env)
    .scenario.ssr.filter((s) => s.module === WATER_MODULE)
    .map((s) => (s.params ?? {}) as unknown as WaterParams);

/** The `water` SSR that governs `hex`, if any. */
export function waterAt(env: QueryEnv, hex: HexId): WaterParams | undefined {
  return waterParams(env).find((p) => !p.hexes || p.hexes.includes(hex));
}

/** The kind of Water Obstacle the map prints in `hex` (frozen or not), or undefined. */
export function printedWater(env: QueryEnv, hex: HexId): 'pond' | 'river' | 'canal' | 'lake' | undefined {
  const map = statics(env).map;
  const id = map.hex(hex)?.terrain ?? map.offboardHex(hex)?.terrain;
  return id ? statics(env).terrain[id]?.waterObstacle : undefined;
}

export const iceState = (env: QueryEnv): IceState => (env.state.ext[ICE_EXT] as IceState | undefined) ?? { broken: [], limit: 5 };

/** Whether the scenario's water is frozen (ASLRB B21.6): Ground or Deep Snow (E3.722), or ice by SSR. */
export function subZero(env: QueryEnv, hex: HexId): boolean {
  const ssr = waterAt(env, hex)?.ice;
  if (ssr !== undefined) return ssr;
  const g = weatherOf(env).ground;
  return g === 'snow' || g === 'deepSnow';
}

/** Whether `hex` is frozen over (ASLRB B21.6): a Water Obstacle (not an ocean) in sub-zero temperature whose ice is unbroken. */
export function isFrozen(env: QueryEnv, hex: HexId): boolean {
  const w = printedWater(env, hex);
  if (!w || !subZero(env, hex)) return false;
  return !iceState(env).broken.includes(hex);
}

/** Whether `hex` is a Water Obstacle hex (ASLRB B21.1): its terrain is water and it is not frozen (B21.6). */
export function isWaterObstacle(env: QueryEnv, hex: HexId): boolean {
  return !!terrainOf(env, hex).waterObstacle && !isFrozen(env, hex);
}

/** A river hex's depth (ASLRB B21.122): deep unless an SSR says otherwise. */
export function riverDepth(env: QueryEnv, hex: HexId): 'fordable' | 'deep' | 'flooded' {
  return waterAt(env, hex)?.depth ?? 'deep';
}

/** Whether Infantry/Cavalry may ford `hex` at all (ASLRB B21.41): a river defined fordable and not frigid. */
export function fordableRiver(env: QueryEnv, hex: HexId): boolean {
  if (!isWaterObstacle(env, hex) || terrainOf(env, hex).waterObstacle !== 'river') return false;
  const w = waterAt(env, hex);
  return riverDepth(env, hex) === 'fordable' && !w?.frigid;
}

/** The Current of the river in `hex` (ASLRB B21.121), or undefined (slow, or no current stated). */
export function currentAt(env: QueryEnv, hex: HexId): { dir: number; force: CurrentForce } | undefined {
  if (!isWaterObstacle(env, hex) || terrainOf(env, hex).waterObstacle !== 'river') return undefined;
  return waterAt(env, hex)?.current;
}

/** The hexsides (as `sideToward` numbers them) a Current `dir` flows out through: one, or the two beside a hexspine (x.5). */
export function currentSides(dir: number): number[] {
  return Number.isInteger(dir) ? [mod6(dir)] : [mod6(Math.floor(dir)), mod6(Math.ceil(dir))];
}

/**
 * The water hexes downstream of `hex` (ASLRB B21.121): across the hexside the Current flows out through, or the two beside
 * the hexspine it flows along. In hex-id order: the first is the lower coordinate (B21.121's drift dr 1-3).
 */
export function downstreamHexes(env: QueryEnv, hex: HexId): HexId[] {
  const c = currentAt(env, hex);
  if (!c) return [];
  const map = statics(env).map;
  const sides = currentSides(c.dir);
  return map
    .neighbors(hex)
    .filter((nb) => {
      const k = sideToward(map, hex, nb);
      return k !== null && sides.includes(k) && !!printedWater(env, nb);
    })
    .sort();
}

/** Whether a step from `hex` to `to` goes directly against its Current (ASLRB B21.41: not against a heavy current). */
export function againstCurrent(env: QueryEnv, hex: HexId, to: HexId): boolean {
  const c = currentAt(env, hex);
  if (!c) return false;
  const k = sideToward(statics(env).map, hex, to);
  return k !== null && currentSides(c.dir).some((d) => mod6(d + 3) === k);
}

/**
 * Whether Current affects `hex` (ASLRB B21.121): not where opposite sides of it are bordered by ground hexes (a stretch one
 * hex wide between two banks, "7CC4, 7K2, 7H1"), nor under slow current.
 */
export function driftApplies(env: QueryEnv, hex: HexId): boolean {
  const c = currentAt(env, hex);
  if (!c || c.force === 'slow') return false;
  const map = statics(env).map;
  const ground = (k: number) => {
    const nb = map.neighbors(hex).find((n) => sideToward(map, hex, n) === mod6(k));
    return !!nb && !printedWater(env, nb);
  };
  for (let k = 0; k < 3; k++) if (ground(k) && ground(k + 3)) return false;
  return true;
}

/** The amphibians whose owner picks the hex they drift into this APh (ASLRB B21.121), and the hexes each may pick. */
export const DRIFT_EXT = 'asl.drift';
export type DriftPending = Record<PieceId, HexId[]>;
export type DriftChooseAction = Action & { type: 'asl.drift.choose'; vehicle: PieceId; hex: HexId };

/**
 * Whether a unit IN the river hex `hex` drifts in this APh (ASLRB B21.121, D16.22): under a moderate current in its own APh,
 * under a heavy one in every APh; never where Current has no effect. Not in the Player Turn it was launched or landed: the
 * caller (the amphibian rules) knows that.
 */
export function driftDue(env: QueryEnv, hex: HexId, side: string): boolean {
  if (env.state.phase !== 'APh' || !driftApplies(env, hex)) return false;
  const force = currentAt(env, hex)!.force;
  return force === 'heavy' || env.state.attacker === side;
}

/**
 * Drifts `vehicle` one hex downstream (ASLRB B21.121): "If there is more than one adjacent downstream hex to drift to, power
 * boats and non-Immobile amphibious vehicles may choose the drift hex if manned by non-broken/shocked/stunned PRC. The
 * drift hex of all paddled or abandoned boats, and abandoned or shocked/stunned/immobilized amphibians, is determined by
 * dr: 1-3 lower hex coordinate, 4-6 higher hex coordinate." With `canChoose` and two hexes the owner is asked
 * (`asl.drift.choose`): 'pending' is returned. Returns the hex drifted into, or null when there is none to drift to.
 */
export function driftStep(ctx: Ctx, vehicle: PieceId, canChoose: boolean): HexId | 'pending' | null {
  const p = ctx.state.pieces[vehicle];
  if (!p || p.loc.kind !== 'hex') return null;
  const from = p.loc.hex;
  const hexes = downstreamHexes(ctx, from);
  if (!hexes.length) return null;
  if (hexes.length > 1 && canChoose) {
    const pending = { ...((ctx.state.ext[DRIFT_EXT] as DriftPending | undefined) ?? {}), [vehicle]: hexes };
    ctx.emit('asl.drift.pending', { pending });
    return 'pending';
  }
  const dr = hexes.length > 1 ? ctx.roll('Drift dr', 1).total : null;
  const to = dr === null ? hexes[0]! : dr <= 3 ? hexes[0]! : hexes[1]!;
  driftTo(ctx, vehicle, from, to, dr);
  return to;
}

function driftTo(ctx: Ctx, vehicle: PieceId, from: HexId, to: HexId, dr: number | null) {
  ctx.emit('asl.drift', { vehicle, from, to, dr });
  ctx.emit('piece.moved', { id: vehicle, loc: { kind: 'hex', hex: to } });
}

const WATER_WHY = 'Water Obstacle: only a bridge, boat or amphibian enters it, or Infantry fording a fordable river (ASLRB B21.4); swimming (E6) and boats (E5) are not in the game';

/** Why Personnel may not step from `from` into `to` for its water, or null (fording a fordable river is `asl/fording.ts`'s). */
export function waterStepIllegal(env: QueryEnv, to: HexId): string | null {
  if (!isWaterObstacle(env, to) || fordableRiver(env, to)) return null;
  return `${hexName(env, to)}: ${WATER_WHY}`;
}

export const aslWaterModule: RuleModule = {
  id: 'asl.water',
  ref: 'ASLRB B21',
  summary: 'Water Obstacles: only amphibians enter (or Infantry fording a fordable river); no rout into them, no Bypass along them; ice in sub-zero weather.',
  requires: ['sk1.movement', 'sk1.terrain', 'sk1.rout'],
  install(r) {
    r.event<{ ice: IceState }>({
      type: 'asl.ice.set',
      apply(d, p) {
        d.ext[ICE_EXT] = p.ice;
      },
    });
    r.event<{ pending: DriftPending | null }>({
      type: 'asl.drift.pending',
      apply(d, p) {
        if (p.pending && Object.keys(p.pending).length) d.ext[DRIFT_EXT] = p.pending;
        else delete d.ext[DRIFT_EXT];
      },
    });
    r.event<{ vehicle: PieceId; from: HexId; to: HexId; dr: number | null }>({ type: 'asl.drift', apply() {} });
    const pendingOf = (env: QueryEnv) => (env.state.ext[DRIFT_EXT] as DriftPending | undefined) ?? {};
    r.action<DriftChooseAction>({
      type: 'asl.drift.choose',
      decisionKinds: [PHASE_DECISION],
      legal: (env, d) =>
        Object.entries(pendingOf(env))
          .filter(([v]) => env.state.pieces[v]?.side === d.owner)
          .flatMap(([vehicle, hexes]) => hexes.map((hex) => ({ type: 'asl.drift.choose' as const, side: d.owner, vehicle, hex }))),
      validate(env, a) {
        const hexes = pendingOf(env)[a.vehicle];
        if (!hexes) return 'That vehicle has no drift to choose';
        if (env.state.pieces[a.vehicle]?.side !== a.side) return 'Not your vehicle';
        return hexes.includes(a.hex) ? null : `It drifts into ${hexes.map((h) => hexName(env, h)).join(' or ')} (ASLRB B21.121)`;
      },
      resolve(ctx, a) {
        const p = ctx.state.pieces[a.vehicle]!;
        const rest = { ...pendingOf(ctx) };
        delete rest[a.vehicle];
        ctx.emit('asl.drift.pending', { pending: rest });
        driftTo(ctx, a.vehicle, (p.loc as { hex: HexId }).hex, a.hex, null);
        ctx.popDecision();
        askPhaseOwner(ctx, phaseOwner(ctx));
      },
    });
    // The APh ends only once every owner has picked its drift hex.
    r.contribute({
      id: 'asl.drift.pendingBlocks',
      query: 'phase.endBlocked',
      ref: 'ASLRB B21.121',
      apply: (v, _c, env) => v ?? (Object.keys(pendingOf(env)).length ? 'Choose the hex each drifting amphibian drifts into first (ASLRB B21.121)' : null),
    });
    // Ice (B21.6): a frozen Water Obstacle hex is Open Ground for all purposes.
    r.contribute({
      id: 'asl.water.ice',
      query: 'hex.terrain',
      ref: 'ASLRB B21.6',
      layer: 50,
      when: ({ hex }, env) => !!printedWater(env, hex) && isFrozen(env, hex),
      apply: () => 'open',
    });
    r.contribute({
      id: 'asl.water.step',
      query: 'move.stepIllegal',
      ref: 'ASLRB B21.4',
      apply: (v, { ms, to }, env) => v ?? (ms.vehicle ? null : waterStepIllegal(env, hexOfLoc(to))),
    });
    r.contribute({
      id: 'asl.water.rout',
      query: 'rout.stepIllegal',
      ref: 'ASLRB A10.51',
      apply: (v, { to }, env) => {
        if (v) return v;
        const hex = hexOfLoc(to);
        return isWaterObstacle(env, hex) && !fordableRiver(env, hex) ? `${hexName(env, hex)} is an unbridged Water Obstacle: not traversable by a routing unit (ASLRB A10.51)` : null;
      },
    });
    r.contribute({
      id: 'asl.water.vehicle',
      query: 'vehicle.stepIllegal',
      ref: 'ASLRB B21.4',
      // After the Starter Kit's own reasons (not started, out of its VCA), in place of its "cannot enter that terrain".
      apply(v, { ms, to }, env) {
        if ((v && v !== 'The vehicle cannot enter that terrain') || !isWaterObstacle(env, to)) return v;
        const vehicle = ms.units[0];
        if (vehicle && env.query('vehicle.waterEntry', { vehicle, hex: to }, false)) return null;
        return `${hexName(env, to)}: Water Obstacle, only an amphibian may enter it (ASLRB B21.4)`;
      },
    });
    // A4.3: a hexside covered by a Water Obstacle may not be Bypassed on either side (and Q&A: nor one partly covered).
    r.contribute({
      id: 'asl.water.bypass',
      query: 'move.bypassIllegal',
      ref: 'ASLRB A4.3',
      apply(v, { bypass }, env) {
        if (v || !bypass) return v;
        const wet = bypass.find((h) => !!printedWater(env, h) && isWaterObstacle(env, h));
        return wet ? `The hexside along ${hexName(env, wet)} is a Water Obstacle hexside: no Bypass along it (ASLRB A4.3)` : null;
      },
    });
  },
};
