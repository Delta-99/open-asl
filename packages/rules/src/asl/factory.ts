import type { HexId, PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { hexOfLoc, isGroundLoc, } from '../common/location';
import { sideToward } from '../common/hexCorners';
import { statics } from '../common/pieces';
import type { FireAttackCtx } from '../sk1/fire';
import { FORTIFIED_DRM } from '../sk1/fortified';
import { MOVE_ENTER, MOVE_ENTERED, moveInternals, moveState, type MoveEnterFn, type MoveEnteredFn, type MoveState } from '../sk1/movement';
import { controlState } from '../sk1/scenario';
import { pieceOf, setTags } from '../sk1/status';
import { terrainOf, type LosTrace } from '../sk1/terrain';
import { isCe, vehicle } from '../sk3/status';
import { bogCheck } from '../sk3/vehicleMove';
import { rubbleAt, rubbleLocation } from './rubble';

/*
 * Factories (ASLRB B23.74-B23.743). "A Factory exists only by SSR": the map marks every hex of the building the SSR names
 * with the feature `factory` (the content package's `factory` SSR; a test map writes it), and the printed stairwell hexes of
 * that building with `factory-stairwell`. The map also takes the building's upper levels away ("it has no upper level floors
 * — all occupants are at ground level", B23.74) and makes it a 2½-level LOS obstacle if it has a printed stairwell, 1½ if not.
 *
 * - B23.741 LOS: a Factory hex does not block a LOS between units in the same building traced entirely within the building
 *   depiction; each Factory hex it is traced through is a +1 Hindrance (the EX: D6 to D9 through D7 and D8 is +2). "Entirely
 *   within the depiction" is read hexside by hexside: every intervening hex is an unrubbled hex of that Factory, and each
 *   step from one hex to the next crosses a Factory hexside, a hexside between two of its hexes that the depiction covers
 *   (closed to Bypass on both sides; the EX's E7 to D8 crosses open ground and so is not).
 * - B23.741 TEM: fire traced completely through the same building takes +1, not the building's TEM; normal building TEM
 *   applies to Indirect Fire, and to fire from outside the Factory. A unit in a rubbled hex of the Factory fires "as coming
 *   from a Factory Location" (B23.743; the EX's 4-4-7 in C6 gets +1 against D6 "even though the LOF leaves the building
 *   depiction"). The extra +1 of a Fortified Factory Location does not apply vs Indirect Fire (and applies on every other
 *   hexside: Q&A to B23.74 & B23.9).
 * - B23.741 Residual FP: Building TEM applies if the moving unit entered across a non-building hexside or is Bypassing in the
 *   hex; otherwise the Factory's +1.
 * - B23.743: a ground-level Factory Location beside a rubbled hex of the same Factory has +1 TEM against fire from outside
 *   the Factory traced over that rubble and across the building depiction into the target (the EX's 4-5-8 in D4 against C7).
 * - B23.742 MF: Infantry move from a Factory hex to another of the same building through a Factory hexside for one MF (from
 *   a rubbled Factory hex too, B23.743: the EX's 4-4-7 in C6 enters D6, C7 or B6 for one MF). A Vehicular-Sized Entrance (a
 *   Factory Location with a printed stairwell or a road hexside) is entered from outside the Factory at Open Ground cost by
 *   any unit, if its hex is Controlled by the mover's side (Q&A: Infantry need not cross the road hexside).
 * - B23.742 MP: a fully-tracked AFV already inside moves to another hex of the same Factory at ¼ (FRU) of its MP allotment,
 *   with a Bog Check whose building DRM is +1 (the Bog Check DRM chart: "+1 instead if moving from Factory hex to non-rubble
 *   hex within the same Factory"); any other vehicle may not move directly from one Factory hex to another. Leaving the
 *   building costs the building entrance cost (half the MP allotment, B23.41) on top of the hex entered, with a Bog Check and
 *   the B23.41 rubble chance in the Factory hex before it leaves; a vehicle that set up there checks nothing (Q&A to A2.9 &
 *   B23.742). Any vehicle enters or leaves through a friendly-Controlled Vehicular-Sized Entrance at Open Ground cost, with no
 *   Bog Check, CE or not (D5.3: a CE AFV may enter/exit a building only at Open Ground cost or moving entirely within a
 *   Factory). A VCA change in a Factory Location risks Bog, as in any building. Factories have no cellars (B23.41).
 */

/** The map feature of every hex of a Factory building (ASLRB B23.74). */
export const FACTORY = 'factory';
/** The map feature of a Factory hex with a printed stairwell: a Vehicular-Sized Entrance (ASLRB B23.742). */
export const FACTORY_STAIRWELL = 'factory-stairwell';
/** Set on a vehicle that entered a Factory other than through a Vehicular-Sized Entrance; off once it leaves (B23.742). */
export const FACTORY_ENTERED = 'factoryEntered';
const EXITING_EXT = 'asl.factory.exiting';
export const FACTORY_EXIT_EVENT = 'asl.factory.exit';

const mapOf = (env: QueryEnv) => statics(env).map;

/** Whether `hex` is a hex of a Factory (ASLRB B23.74), rubbled or not (B23.743: still part of it). */
export const isFactoryHex = (env: QueryEnv, hex: HexId): boolean => !!mapOf(env).hex(hex)?.features.includes(FACTORY);
/** Whether the Factory hex `hex` is rubbled at ground level (B23.743: no longer a building hex). */
export const factoryRubbled = (env: QueryEnv, hex: HexId): boolean => rubbleAt(env, hex)?.from === 0 || terrainOf(env, hex).id.startsWith('rubble');
/** Whether `hex` is an unrubbled Factory hex: a building Location of the Factory. */
export const factoryBuildingHex = (env: QueryEnv, hex: HexId): boolean => isFactoryHex(env, hex) && !factoryRubbled(env, hex);
/** Whether two hexes are of the same Factory building. */
export function sameFactory(env: QueryEnv, a: HexId, b: HexId): boolean {
  if (!isFactoryHex(env, a) || !isFactoryHex(env, b)) return false;
  const ia = mapOf(env).hex(a)?.buildingId;
  return !!ia && ia === mapOf(env).hex(b)?.buildingId;
}

/** Whether the depiction of `hex` covers its hexside toward `nb` (closed to Bypass, ASLRB A4.3). */
function depictionCovers(env: QueryEnv, hex: HexId, nb: HexId): boolean {
  const map = mapOf(env);
  const k = sideToward(map, hex, nb);
  if (k === null) return false;
  return ((map.bypassSides?.(hex) ?? 0) & (1 << k)) === 0;
}

/**
 * A Factory hexside (ASLRB B23.742): between two unrubbled hexes of the same Factory, covered by the building depiction on
 * both sides.
 */
export function factoryHexside(env: QueryEnv, a: HexId, b: HexId): boolean {
  if (mapOf(env).distance(a, b) !== 1 || !sameFactory(env, a, b)) return false;
  if (factoryRubbled(env, a) || factoryRubbled(env, b)) return false;
  return depictionCovers(env, a, b) && depictionCovers(env, b, a);
}

/**
 * Whether a LOS from `from` to `to` (hexes of the same Factory) is traced entirely within the building depiction (B23.741),
 * and the intervening hexes it is traced through. A rubbled end is a Factory Location for fire from it (B23.743): its own
 * step needs no Factory hexside.
 */
export function withinFactory(env: QueryEnv, from: HexId, to: HexId): { within: boolean; through: HexId[][] } {
  const map = mapOf(env);
  if (from === to || !sameFactory(env, from, to)) return { within: false, through: [] };
  const steps = map.lineSteps ? map.lineSteps(from, to) : map.los(from, to).crossed.filter((x) => x.hex !== from && x.hex !== to).map((x) => [x.hex]);
  if (!steps.every((s) => s.every((h) => factoryBuildingHex(env, h) && sameFactory(env, h, from)))) return { within: false, through: steps };
  const chain: HexId[][] = [[from], ...steps, [to]];
  for (let i = 1; i < chain.length; i++) {
    const prev = chain[i - 1]!;
    const next = chain[i]!;
    const rubbleEnd = (i === 1 && factoryRubbled(env, from)) || (i === chain.length - 1 && factoryRubbled(env, to));
    if (rubbleEnd) continue;
    if (!prev.some((p) => next.some((n) => p === n || factoryHexside(env, p, n)))) return { within: false, through: steps };
  }
  return { within: true, through: steps };
}

/** Whether the Factory's +1 TEM replaces the building TEM against one firer in `firerHex` at `target` (B23.741, B23.743). */
function factoryTemFrom(env: QueryEnv, firerHex: HexId, target: HexId): boolean {
  if (sameFactory(env, firerHex, target)) {
    // From a rubbled hex of the same Factory: "treated as coming from a Factory Location" (B23.743).
    if (factoryRubbled(env, firerHex)) return true;
    return withinFactory(env, firerHex, target).within;
  }
  // B23.743: from outside, over a rubbled hex of the Factory beside the target and across the depiction into it.
  const map = mapOf(env);
  const steps = map.lineSteps ? map.lineSteps(firerHex, target) : [];
  const last = steps[steps.length - 1] ?? (map.distance(firerHex, target) === 1 ? [firerHex] : []);
  return last.some((h) => h !== firerHex && sameFactory(env, h, target) && factoryRubbled(env, h) && depictionCovers(env, target, h));
}

/**
 * Whether attack `attack` gets the Factory's +1 TEM instead of the building TEM (ASLRB B23.741, B23.743): never vs Indirect
 * Fire, nor at a rubbled hex; Residual FP by how the mover came in; otherwise every firing part must qualify.
 */
export function factoryTemApplies(env: QueryEnv, attack: FireAttackCtx): boolean {
  const target = hexOfLoc(attack.target);
  if (!isGroundLoc(attack.target) || !factoryBuildingHex(env, target)) return false;
  if (attack.ordnance?.indirect) return false;
  if (attack.residual) {
    const ms = moveState(env);
    if (ms?.bypass) return false;
    const from = attack.moving?.from ?? ms?.from ?? null;
    return !!from && sameFactory(env, from, target) && (factoryRubbled(env, from) || factoryHexside(env, from, target));
  }
  if (!attack.parts.length) return false;
  return attack.parts.every((p) => factoryTemFrom(env, p.hex, target));
}

/** A Vehicular-Sized Entrance (B23.742): an unrubbled Factory hex with a printed stairwell or a road hexside. */
export function isVehicularEntrance(env: QueryEnv, hex: HexId): boolean {
  if (!factoryBuildingHex(env, hex)) return false;
  const map = mapOf(env);
  if (map.hex(hex)!.features.includes(FACTORY_STAIRWELL)) return true;
  return map.neighbors(hex).some((n) => !!map.roadHexside?.(hex, n));
}
/** Whether `side` may use the Open Ground entrance of `hex` (B23.742: "provided the hex is controlled by friendly forces"). */
export const entranceOpenTo = (env: QueryEnv, hex: HexId, side: string): boolean => isVehicularEntrance(env, hex) && controlState(env).hexes[hex] === side;

/** Open Ground MP by movement type (Terrain Chart row 1): Fully Tracked and halftracks 1, Armored Cars 3, trucks 4. */
function openGroundMp(d: { tracked: boolean; movementType?: string }): number {
  if (d.tracked || d.movementType === 'halftrack') return 1;
  return d.movementType === 'truck' ? 4 : 3;
}

/** The step a moving vehicle is making in Factory terms, or null when no Factory is involved. */
type VehicleFactoryStep = { kind: 'interior' } | { kind: 'enterVse' } | { kind: 'exit'; vse: boolean };
function vehicleFactoryStep(env: QueryEnv, ms: MoveState, to: HexId): VehicleFactoryStep | null {
  const from = ms.hex ?? null;
  const p = env.state.pieces[ms.units[0]!];
  if (!p) return null;
  const inFrom = !!from && factoryBuildingHex(env, from) && !env.query('vehicle.inBypass', { vehicle: p.id, hex: from }, false);
  if (inFrom && factoryBuildingHex(env, to) && sameFactory(env, from!, to)) return { kind: 'interior' };
  if (inFrom && !(isFactoryHex(env, to) && sameFactory(env, from!, to))) return { kind: 'exit', vse: entranceOpenTo(env, from!, p.side) };
  if (factoryBuildingHex(env, to) && !(from && sameFactory(env, from, to)) && entranceOpenTo(env, to, p.side)) return { kind: 'enterVse' };
  return null;
}

const quarterMp = (mp: number) => Math.ceil(mp / 4);

export const aslFactoryModule: RuleModule = {
  id: 'asl.factory',
  ref: 'ASLRB B23.74-B23.743',
  summary: 'Factories: no upper levels, LOS inside the building with a +1 Hindrance per hex, +1 TEM to fire from within, one MF between Factory hexes, AFV movement inside at ¼ MP, Vehicular-Sized Entrances.',
  requires: ['asl.los', 'asl.levels', 'asl.rubble'],
  install(r) {
    // ---------------------------------------------------------------- B23.741 LOS inside the Factory
    r.contribute({
      id: 'asl.factory.los',
      query: 'los.trace',
      layer: 1,
      ref: 'ASLRB B23.741',
      apply(v: LosTrace, c, env): LosTrace {
        if (!isGroundLoc(c.from) || !isGroundLoc(c.to)) return v;
        const from = hexOfLoc(c.from);
        const to = hexOfLoc(c.to);
        if (!sameFactory(env, from, to)) return v;
        const { within, through } = withinFactory(env, from, to);
        if (!within) return v;
        // Each Factory hex the LOS is traced through is a +1 Hindrance (one per step: two hexes where it runs along their hexside).
        const parts: LosTrace['parts'] = through.map((s) => ({ label: '+1 Factory hindrance', hex: s[0]!, drm: 1, terrain: FACTORY }));
        return { clear: true, hindrance: parts.length, parts };
      },
    });

    // B23.25 keeps a LOS out of a building Location entered across a hexside within the depiction; inside a Factory B23.741
    // lets it be traced there.
    r.suppress<'los.trace'>({
      id: 'asl.factory.not-b23.25',
      query: 'los.trace',
      target: 'asl.levels.los-entry-hexside',
      ref: 'ASLRB B23.741',
      when: ({ from, to }, env) => isGroundLoc(from) && isGroundLoc(to) && withinFactory(env, hexOfLoc(from), hexOfLoc(to)).within,
    });

    // ---------------------------------------------------------------- B23.741 TEM
    r.suppress<'fire.drm'>({
      id: 'asl.factory.no-building-tem',
      query: 'fire.drm',
      target: 'sk1.drm.tem',
      ref: 'ASLRB B23.741',
      when: ({ attack }, env) => factoryTemApplies(env, attack),
    });
    r.contribute({
      id: 'asl.factory.tem',
      query: 'fire.drm',
      ref: 'ASLRB B23.741',
      label: '+1 TEM (Factory)',
      when: ({ attack }, env) => factoryTemApplies(env, attack),
      apply: (v) => v + 1,
    });
    // "The extra +1 TEM for a Fortified Factory Location does not apply vs Indirect Fire."
    r.suppress<'fire.drm'>({
      id: 'asl.factory.fortified-not-indirect',
      query: 'fire.drm',
      target: FORTIFIED_DRM,
      ref: 'ASLRB B23.741',
      when: ({ attack }, env) => !!attack.ordnance?.indirect && factoryBuildingHex(env, hexOfLoc(attack.target)),
    });

    // ---------------------------------------------------------------- B23.742 MF
    r.contribute({
      id: 'asl.factory.mf',
      query: 'move.cost',
      layer: 1,
      ref: 'ASLRB B23.742, B23.743',
      label: '1 MF across a Factory hexside',
      when: ({ unit, from, to, loc }, env) => {
        if (!from || (loc && !isGroundLoc(loc)) || !factoryBuildingHex(env, to) || !sameFactory(env, from, to)) return false;
        const p = env.state.pieces[unit];
        if (!p || vehicle(env, p)) return false;
        return factoryRubbled(env, from) || factoryHexside(env, from, to);
      },
      apply: () => 1,
    });
    r.contribute({
      id: 'asl.factory.entrance-mf',
      query: 'move.cost',
      layer: 1,
      ref: 'ASLRB B23.742',
      label: '1 MF: Vehicular-Sized Entrance',
      when: ({ unit, from, to, loc }, env) => {
        if ((loc && !isGroundLoc(loc)) || (from && sameFactory(env, from, to))) return false;
        const p = env.state.pieces[unit];
        return !!p && !vehicle(env, p) && entranceOpenTo(env, to, p.side);
      },
      apply: () => 1,
    });

    // ---------------------------------------------------------------- B23.742 MP
    r.contribute({
      id: 'asl.factory.vehicle-mp',
      query: 'vehicle.stepEntryCost',
      layer: 10,
      ref: 'ASLRB B23.742',
      apply(v, { ms, to }, env) {
        const step = vehicleFactoryStep(env, ms, to);
        if (!step) return v;
        const d = vehicle(env, pieceOf(env, ms.units[0]!));
        if (!d) return v;
        if (step.kind === 'interior') return d.tracked ? quarterMp(d.mp) : Infinity;
        if (step.kind === 'enterVse') return openGroundMp(d);
        // Leaving: the building entrance cost is expended in the building (B23.41), unless through a friendly entrance.
        return step.vse || !Number.isFinite(v) ? v : v + d.mp / 2;
      },
    });
    r.contribute({
      id: 'asl.factory.vehicle-step',
      query: 'vehicle.stepIllegal',
      layer: 10,
      ref: 'ASLRB B23.742, D5.3',
      apply(v, { ms, to, ignoreMp }, env) {
        const step = vehicleFactoryStep(env, ms, to);
        if (!step) return v;
        const p = pieceOf(env, ms.units[0]!);
        const d = vehicle(env, p);
        if (!d) return v;
        if (step.kind === 'interior' && !d.tracked) return 'A vehicle other than a fully-tracked AFV may not move directly from one Factory hex to another (ASLRB B23.742)';
        if (step.kind === 'exit' && !step.vse && isCe(p)) return 'A Crew Exposed AFV leaves a building only at Open Ground cost: Button Up first, or leave by a friendly Vehicular-Sized Entrance (ASLRB D5.3, B23.742)';
        // A building refusal for a non-tracked or CE vehicle does not hold where B23.742 lets it in or about.
        const open = step.kind === 'enterVse' || (step.kind === 'interior' && d.tracked);
        if (!open || !v || !/may not enter a building/.test(v)) return v;
        if (ignoreMp) return null;
        const cost = env.query('vehicle.stepEntryCost', { ms, to }, Infinity);
        const left = moveInternals.remaining(ms, ms.units[0]!);
        return cost > left + 1e-9 ? `Not enough MP: ${cost} needed, ${left} left` : null;
      },
    });
    // A friendly entrance is entered at Open Ground cost: no Bog Check (B23.742).
    r.contribute({
      id: 'asl.factory.entrance-no-bog',
      query: 'vehicle.bogIn',
      layer: 50,
      ref: 'ASLRB B23.742',
      apply(v, { vehicle: vid, hex, turn }, env) {
        if (!v || turn) return v;
        const ms = moveState(env);
        if (!ms?.vehicle || ms.units[0] !== vid || ms.hex !== hex || !ms.from) return v;
        return factoryBuildingHex(env, hex) && !sameFactory(env, ms.from, hex) && entranceOpenTo(env, hex, pieceOf(env, vid).side) ? false : v;
      },
    });
    // The Bog Check moving inside the Factory: +1, not the building's +3/+4 (Bog Check DRM chart; B23.742).
    const interiorBog = (env: QueryEnv, vid: PieceId, hex: HexId) => {
      if (env.state.ext[EXITING_EXT]) return false;
      const ms = moveState(env);
      return !!ms?.vehicle && ms.units[0] === vid && ms.hex === hex && !!ms.from && factoryBuildingHex(env, hex) && sameFactory(env, ms.from, hex) && !factoryRubbled(env, ms.from);
    };
    r.suppress<'vehicle.bogDrm'>({ id: 'asl.factory.no-half-mp-bog', query: 'vehicle.bogDrm', target: 'sk3.bog.half-mp', ref: 'ASLRB B23.742', when: ({ vehicle: vid, hex }, env) => interiorBog(env, vid, hex) });
    r.contribute({ id: 'asl.factory.bog', query: 'vehicle.bogDrm', ref: 'ASLRB B23.742', label: '+1 moving within a Factory', when: ({ vehicle: vid, hex, crossing }, env) => !crossing && interiorBog(env, vid, hex), apply: (v) => v + 1 });

    // A vehicle that entered other than by a friendly entrance is marked; leaving, it checks Bog and rubble first (B23.742).
    r.event<{ vehicle: PieceId; hex: HexId | null }>({
      type: EXITING_EXT,
      apply(d, p) {
        if (p.hex) d.ext[EXITING_EXT] = { vehicle: p.vehicle, hex: p.hex };
        else delete d.ext[EXITING_EXT];
      },
    });
    r.event<{ vehicle: PieceId; hex: HexId; to: HexId }>({ type: FACTORY_EXIT_EVENT, apply() {} });
    r.procedure<MoveEnteredFn>(MOVE_ENTERED, (next) => (ctx, ms) => {
      next?.(ctx, ms);
      if (!ms.vehicle || !ms.hex) return;
      const p = ctx.state.pieces[ms.units[0]!];
      if (!p || p.loc.kind !== 'hex' || p.loc.hex !== ms.hex) return;
      const inside = factoryBuildingHex(ctx, ms.hex) && !ctx.query('vehicle.inBypass', { vehicle: p.id, hex: ms.hex }, false);
      const fromSame = !!ms.from && sameFactory(ctx, ms.from, ms.hex);
      if (inside && !fromSame && !entranceOpenTo(ctx, ms.hex, p.side) && p.tags[FACTORY_ENTERED] !== true) setTags(ctx, p.id, { [FACTORY_ENTERED]: true });
      if (!inside && !fromSame && p.tags[FACTORY_ENTERED] === true) setTags(ctx, p.id, { [FACTORY_ENTERED]: null });
    });
    r.procedure<MoveEnterFn>(MOVE_ENTER, (next) => (ctx, ms, to, cost, woods, extra) => {
      const toHex = hexOfLoc(to);
      if (!ms.vehicle || !ms.hex || toHex === ms.hex) return next?.(ctx, ms, to, cost, woods, extra);
      const p = pieceOf(ctx, ms.units[0]!);
      const step = vehicleFactoryStep(ctx, ms, toHex);
      if (step?.kind !== 'exit') return next?.(ctx, ms, to, cost, woods, extra);
      const entered = p.tags[FACTORY_ENTERED] === true;
      if (entered) setTags(ctx, p.id, { [FACTORY_ENTERED]: null });
      // Through a friendly entrance, or a vehicle that set up inside (Q&A to A2.9 & B23.742): no check.
      if (step.vse || !entered) return next?.(ctx, ms, to, cost, woods, extra);
      const from = ms.hex;
      ctx.emit(FACTORY_EXIT_EVENT, { vehicle: p.id, hex: from, to: toHex });
      ctx.emit(EXITING_EXT, { vehicle: p.id, hex: from });
      const bogged = bogCheck(ctx, p, from, true, 'exit');
      ctx.emit(EXITING_EXT, { vehicle: p.id, hex: null });
      if (bogged) {
        const now = moveState(ctx) ?? ms;
        ctx.emit('sk1.move.state', { state: { ...now, vehicle: { ...now.vehicle!, stopped: true, started: false, freeStop: false } } });
        moveInternals.spendInPlace(ctx, moveState(ctx) ?? ms, cost, { halted: true });
        moveInternals.afterMfExpenditure(ctx);
        moveInternals.endHaltedUnlessAsked(ctx);
        return;
      }
      if (!ctx.state.pieces[p.id] || ctx.state.pieces[p.id]!.loc.kind !== 'hex') return;
      return next?.(ctx, ms, to, cost, woods, extra);
    });
    // The exit's Bog Check colored dr rubbles the Factory hex as an entry's would (B23.41: ≤ 0, -1 if wooden; no cellar).
    r.on<{ vehicle: PieceId; hex: HexId; dr: [number, number]; why: string }>({
      id: 'asl.factory.exit-rubble',
      event: 'sk3.vehicle.bog',
      handler(ctx, ev) {
        const { hex, dr, why } = ev.payload;
        if (why !== 'exit' || !(ctx.state.ext[EXITING_EXT] as { hex: HexId } | undefined) || !factoryBuildingHex(ctx, hex)) return;
        const drm = terrainOf(ctx, hex).id === 'building-wood' ? -1 : 0;
        if (dr[1] + drm <= 0) rubbleLocation(ctx, hex, { by: 'vehicle' });
      },
    });
  },
};

/** Whether a building entry's Bog Check may drop the vehicle into a cellar or rubble the hex (B23.41; B23.742: none inside). */
export function factoryEntryEffects(env: QueryEnv, vid: PieceId, hex: HexId): { cellar: boolean; rubble: boolean } {
  if (!isFactoryHex(env, hex)) return { cellar: true, rubble: true };
  const ms = moveState(env);
  const interior = !!ms?.from && ms.units[0] === vid && sameFactory(env, ms.from, hex);
  // "Factories do not have cellars" (B23.742); moving inside the Factory is no entry of the building.
  return { cellar: false, rubble: !interior };
}

