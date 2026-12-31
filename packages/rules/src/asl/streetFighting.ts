import { cubeNeighbors, type Action, type HexId, type Piece, type PieceId, type QueryEnv, type RuleModule, type SideId } from '@asl/engine';
import { byId, otherSide, personnelAt, statics, swHeldBy, vehiclesAt } from '../common/pieces';
import { hexOfLoc, isGroundLoc, locOf, locationAt, type LocId } from '../common/location';
import { AP, type AdvanceAction, type AdvanceEnterFn } from '../sk1/advance';
import { FIRST_FIRE, finishDefensiveFire, moveState } from '../sk1/movement';
import { P as MP, type FlushFn } from '../sk1/morale';
import { T, fireMarker, isBroken, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { isWreck, vehicle } from '../sk3/status';
import { paatc } from '../sk3/paatc';
import { resolveVsVehicle } from '../sk3/vehicleCc';
import { hexName } from '../labels';
import { minefieldAt, wireAt } from './fortifications';
import { mineAttack } from './mines';
import { FFE_ENTER, installFfeEnter, type FfeEnterFn } from './ffeEnter';
import { isBuildingLoc } from './rubble';
import { wireArrive } from './wire';
import { hiddenSpotAmong } from './concealment';
import { isHidden } from '../sk2/status';
import { vbmOf } from './vbm';

/**
 * Street Fighting (ASLRB A11.8, D7.211).
 *
 * "Any vehicle in a road hex and ADJACENT to a building hex on both sides of that road is especially vulnerable to CC in
 * that hex": the road's hexsides split the ring of neighbouring hexes into arcs, and a building hex lies in two of them
 * (a Bypass along a road hexside is no road hex, Q&A to A11.8 & B31.1; rubble only by SSR, Q&A to A4.63 & A11.8).
 * - "All Infantry advancing into that road Location from ground level of one or more of those adjacent building hexes
 *   qualify for a Streetfighting Ambush -1/+1 DRM in CC vs the vehicle (cumulative with the normal -1/+1 CC DRM for
 *   Ambush) even if the vehicle is accompanied by escorting Personnel": the advance marks each such unit with the Location
 *   it came from (`streetFrom`); its CC attacks on the vehicle are at -1, the vehicle's on it at +1.
 * - "following any CC attack returned to the same Locations they came from with mines/FFE attacking normally when they
 *   return or at their option remain in the road Location. If broken or pinned or on top of Wire, they would not be
 *   returned" (after every CC attack in the Location, Q&A to A11.8): the end-of-Location choice (`asl/withdrawal.ts`).
 * - "any vehicle in such a road hex may be attacked with CC Reaction Fire (D7.21-.211) by Infantry on the ground level of
 *   those buildings as their Defensive First Fire attack ... the vehicle may not attack back": as the own-hex Reaction
 *   Fire (SK4 3.3.4) with the -1, not by a unit or SW already marked with a fire marker; PAATC first (A11.6); mines attack
 *   it entering the road hex and on its return; on top of Wire there it stays.
 * - A FFE attacks the Street Fighter entering the road hex and returning (C1.51), through `asl.ffe.enter` (`asl/ffeEnter.ts`).
 * - "Any vehicle in stationary Bypass or using VBM is also subject to Street Fighting rules from any Infantry in the
 *   Bypassed obstacle of their hex" (D2.34; Q&A to A11.8 & D2.34: "stationary Bypass" is outside the MPh, "using VBM"
 *   during it): Infantry on the ground level of its own hex have the -1/+1 in CC vs it, and during its MPh may attack it by
 *   CC Reaction Fire with the -1 where they are (no road Location to go into, so no mines, FFE or return).
 */

export const STREET_FROM = 'streetFrom';

/** The building hexes ADJACENT to road hex `hex` that make it a Street Fighting hex (A11.8), or none. */
export function streetBuildings(env: QueryEnv, hex: HexId): HexId[] {
  const map = statics(env).map;
  const h = map.hex(hex);
  if (!h || !h.features.some((f) => f.startsWith('road:'))) return [];
  const near = map.neighbors(hex).map((id) => ({ id, cube: map.hex(id)!.cube }));
  const ring = cubeNeighbors(h.cube).map((c) => near.find((n) => n.cube.q === c.q && n.cube.r === c.r)?.id ?? null);
  const road = ring.map((id) => !!id && (map.roadHexside?.(hex, id) ?? false));
  if (road.filter(Boolean).length < 2) return [];
  // The arcs between the road's hexsides, going round the ring from a road hexside.
  const start = road.indexOf(true);
  const arcs: HexId[][] = [];
  let cur: HexId[] = [];
  for (let k = 1; k <= 6; k++) {
    const i = (start + k) % 6;
    if (road[i]) {
      arcs.push(cur);
      cur = [];
      continue;
    }
    const id = ring[i];
    if (id && isBuildingLoc(env, id)) cur.push(id);
  }
  const withBuildings = arcs.filter((a) => a.length > 0);
  return withBuildings.length >= 2 ? withBuildings.flat().sort() : [];
}

/** Whether a Street Fighter's tag stands: `unit` advanced from ground level of one of the vehicle's hex's buildings. */
export const streetFromOf = (p: Piece | undefined): LocId | null => (p?.tags[STREET_FROM] as LocId | undefined) ?? null;

const enemyVehicles = (env: QueryEnv, loc: LocId, side: SideId) => vehiclesAt(env, loc, otherSide(env.state, side), true).filter((v) => !isWreck(v));

/** Whether Infantry `unit` is in the Bypassed obstacle of vehicle `v`'s hex (its ground level, D2.34). */
function inBypassedObstacle(env: QueryEnv, v: Piece, unit: Piece): boolean {
  const pos = vbmOf(env.state, v);
  const loc = locOf(env.state, unit);
  return !!pos && !!loc && isGroundLoc(loc) && hexOfLoc(loc) === pos.hex && (!!mmc(env, unit) || !!smc(env, unit));
}
/** Whether a CC attack of `attackers` on vehicle `target` is Street Fighting from the obstacle it Bypasses (D2.34). */
const bypassStreet = (env: QueryEnv, attackers: PieceId[], target: PieceId): boolean => {
  const v = env.state.pieces[target];
  return !!v && !!vehicle(env, v) && attackers.some((u) => !!env.state.pieces[u] && inBypassedObstacle(env, v, env.state.pieces[u]!));
};

/** Why `unit` may not Street Fight the moving vehicle by CC Reaction Fire now (A11.8, D7.211, D2.34), or null. */
export function streetReactionIllegal(env: QueryEnv, unit: PieceId, side: SideId): string | null {
  const ms = moveState(env);
  if (!ms?.vehicle || !ms.hex) return 'No vehicle is moving';
  const v = env.state.pieces[ms.units[0]!];
  if (!v || !vehicle(env, v) || isWreck(v)) return 'No vehicle is moving';
  const p = env.state.pieces[unit];
  if (!p || p.side !== side || side === env.state.attacker) return 'Not your unit';
  if (!mmc(env, p) && !smc(env, p)) return 'Only Infantry Street Fight (ASLRB A11.8)';
  const loc = locOf(env.state, p);
  const road = hexOfLoc(ms.hex);
  const own = inBypassedObstacle(env, v, p);
  if (!own && (!loc || !isGroundLoc(loc) || !streetBuildings(env, road).includes(loc as HexId))) return `Only Infantry on the ground level of a building ADJACENT to ${hexName(env, road)} on both sides of its road may Street Fight there (ASLRB A11.8), or Infantry in the obstacle a vehicle in Bypass straddles (D2.34)`;
  if (isBroken(p) || isPinned(p)) return 'The unit must be Good Order and unpinned';
  if (fireMarker(p) || p.tags[T.firedSw] || swHeldBy(env.state, unit).some((w) => fireMarker(w))) return 'Not by a unit (or its SW) already marked as having fired (ASLRB D7.211)';
  return null;
}

/** The units that may Street Fight the moving vehicle by Reaction Fire now. */
export function streetReactors(env: QueryEnv, side: SideId): PieceId[] {
  const ms = moveState(env);
  if (!ms?.vehicle || !ms.hex) return [];
  const v = env.state.pieces[ms.units[0]!];
  const own = v && vbmOf(env.state, v) ? personnelAt(env, vbmOf(env.state, v)!.hex, side) : [];
  return [...streetBuildings(env, hexOfLoc(ms.hex)).flatMap((h) => personnelAt(env, h, side)), ...own]
    .filter((p) => !streetReactionIllegal(env, p.id, side))
    .sort(byId)
    .map((p) => p.id);
}

export const aslStreetFightingModule: RuleModule = {
  id: 'asl.street',
  ref: 'ASLRB A11.8, D7.211',
  summary: 'Street Fighting: the -1/+1 Street Fighting Ambush DRM for Infantry advancing from an adjacent building, their return after the CC, and CC Reaction Fire from those buildings.',
  requires: ['sk1.cc', 'asl.cc', 'asl.mines', 'asl.wire', 'asl.rubble'],
  install(r) {
    installFfeEnter(r);
    r.contribute({ id: 'asl.street.from', query: 'cc.streetFrom', ref: 'ASLRB A11.8', apply: (v, { unit }, env) => v ?? streetFromOf(env.state.pieces[unit]) });
    // The advance from a qualifying building's ground level into the road Location of an enemy vehicle.
    r.procedure<AdvanceEnterFn>(AP.enter, (next) => (ctx, a: AdvanceAction) => {
      const from = new Map(a.units.map((u) => [u, ctx.state.pieces[u] ? locOf(ctx.state, pieceOf(ctx, u)) : null]));
      next?.(ctx, a);
      if (!isGroundLoc(a.to) || !enemyVehicles(ctx, a.to, a.side).length) return;
      const buildings = streetBuildings(ctx, hexOfLoc(a.to));
      for (const u of [...a.units].sort()) {
        const f = from.get(u);
        const p = ctx.state.pieces[u];
        if (!f || !p || locOf(ctx.state, p) !== a.to || !isGroundLoc(f) || !buildings.includes(f as HexId)) continue;
        setTags(ctx, u, { [STREET_FROM]: f });
      }
    });
    // -1 to their CC attacks on the vehicle, +1 to the vehicle's on them.
    r.contribute({
      id: 'asl.street.drm',
      query: 'cc.drm',
      ref: 'ASLRB A11.8',
      label: '-1 Street Fighting Ambush',
      when: ({ attackers, targets }, env) => targets.length === 1 && !!env.state.pieces[targets[0]!] && !!vehicle(env, pieceOf(env, targets[0]!)) && attackers.some((u) => !!streetFromOf(env.state.pieces[u])),
      apply: (v) => v - 1,
    });
    // D2.34: in the CCPh, vs a vehicle in stationary Bypass from the obstacle (its Reaction Fire takes the -1 itself).
    r.contribute({
      id: 'asl.street.bypass',
      query: 'cc.drm',
      ref: 'ASLRB A11.8, D2.34',
      label: '-1 Street Fighting Ambush (vehicle in Bypass)',
      when: ({ attackers, targets }, env) =>
        env.state.phase === 'CCPh' && targets.length === 1 && !attackers.some((u) => !!streetFromOf(env.state.pieces[u])) && bypassStreet(env, attackers, targets[0]!),
      apply: (v) => v - 1,
    });
    r.contribute({
      id: 'asl.street.bypassVsFighter',
      query: 'cc.targetDrm',
      ref: 'ASLRB A11.8, D2.34',
      label: '+1 Street Fighting Ambush (vehicle in Bypass)',
      when: ({ attackers, target }, env) =>
        env.state.phase === 'CCPh' && !streetFromOf(env.state.pieces[target]) && attackers.some((u) => !!env.state.pieces[u] && !!vehicle(env, env.state.pieces[u]!) && !!env.state.pieces[target] && inBypassedObstacle(env, env.state.pieces[u]!, env.state.pieces[target]!)),
      apply: (v) => v + 1,
    });
    r.contribute({
      id: 'asl.street.vsFighter',
      query: 'cc.targetDrm',
      ref: 'ASLRB A11.8',
      label: '+1 Street Fighting Ambush',
      when: ({ attackers, target }, env) => !!streetFromOf(env.state.pieces[target]) && attackers.some((u) => !!vehicle(env, pieceOf(env, u))),
      apply: (v) => v + 1,
    });
    // A Street Fighter that went back (or stayed) is one no longer after its CCPh.
    r.on<{ phase: string }>({
      id: 'asl.street.end',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'CCPh') return;
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[STREET_FROM] !== undefined).sort(byId)) setTags(ctx, p.id, { [STREET_FROM]: null });
      },
    });
    r.on<{ from: LocId; to: LocId; units: PieceId[]; reason: string }>({
      id: 'asl.street.returned',
      event: 'asl.cc.withdrew',
      handler(ctx, ev) {
        if (ev.payload.reason !== 'street') return;
        for (const u of ev.payload.units) if (ctx.state.pieces[u]?.tags[STREET_FROM] !== undefined) setTags(ctx, u, { [STREET_FROM]: null });
      },
    });

    // ---------------------------------------------------------------- D7.211: Street Fighting CC Reaction Fire
    r.event<{ unit: PieceId; vehicle: PieceId; from: LocId; road: LocId; stays: boolean }>({ type: 'asl.street.reaction', apply() {} });
    r.action<Action & { unit: PieceId }>({
      type: 'reactionFire.street',
      decisionKinds: [FIRST_FIRE],
      legal: (env) => streetReactors(env, otherSide(env.state, env.state.attacker)).map((unit) => ({ type: 'reactionFire.street', unit })),
      validate: (env, a) => streetReactionIllegal(env, a.unit, a.side),
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        const vehicleId = ms.units[0]!;
        const road = ms.hex!;
        const roadHex = hexOfLoc(road);
        const from = locOf(ctx.state, pieceOf(ctx, a.unit))!;
        const done = () => {
          ctx.proc<FlushFn>(MP.flushLeaderLoss)(ctx);
          if (ctx.state.pieces[a.unit]?.loc.kind === 'hex') setTags(ctx, a.unit, { [T.fire]: 'first' });
          finishDefensiveFire(ctx, [a.unit]);
        };
        // A MMC first passes its PAATC (A11.6); a failure pins it and ends the attempt.
        if (mmc(ctx, pieceOf(ctx, a.unit)) && !paatc(ctx, a.unit, vehicleId, 'reactionFire')) return done();
        // From the obstacle the vehicle Bypasses it attacks where it is (D2.34).
        if (inBypassedObstacle(ctx, pieceOf(ctx, vehicleId), pieceOf(ctx, a.unit))) {
          resolveVsVehicle(ctx, a.side, [a.unit], vehicleId, { reaction: true, extraDrm: { value: -1, label: '-1 Street Fighting Ambush (ASLRB A11.8, D2.34)' } });
          return done();
        }
        // Mines attack it as it goes into the road Location (D7.211); broken or pinned there, it attacks no more.
        if (minefieldAt(ctx, roadHex)) {
          mineAttack(ctx, { hex: roadHex, units: [a.unit], way: 'enter', by: 'advance' });
          const p = ctx.state.pieces[a.unit];
          if (!p || p.loc.kind !== 'hex' || isBroken(p) || isPinned(p)) return done();
        }
        // So does a FFE over the road hex (C1.51 "enters a hex of the Blast Area"; A11.8 "mines/FFE attacking normally").
        ctx.proc<FfeEnterFn>(FFE_ENTER)(ctx, [a.unit], from, road, 'street');
        const q = ctx.state.pieces[a.unit];
        if (!q || q.loc.kind !== 'hex' || isBroken(q) || isPinned(q)) return done();
        resolveVsVehicle(ctx, a.side, [a.unit], vehicleId, { reaction: true, extraDrm: { value: -1, label: '-1 Street Fighting Ambush (ASLRB A11.8)' } });
        const p = ctx.state.pieces[a.unit];
        if (!p || p.loc.kind !== 'hex') return done();
        // On top of Wire in the road Location it stays there (D7.211); otherwise it goes back, mines attacking it there.
        const stays = !!wireAt(ctx, roadHex);
        ctx.emit('asl.street.reaction', { unit: a.unit, vehicle: vehicleId, from, road, stays });
        if (stays) {
          ctx.emit('piece.moved', { id: a.unit, loc: locationAt(road) });
          wireArrive(ctx, [a.unit], roadHex);
        } else {
          if (minefieldAt(ctx, hexOfLoc(from))) mineAttack(ctx, { hex: hexOfLoc(from), units: [a.unit], way: 'enter', by: 'advance' });
          if (ctx.state.pieces[a.unit]?.loc.kind === 'hex') ctx.proc<FfeEnterFn>(FFE_ENTER)(ctx, [a.unit], road, from, 'street');
        }
        done();
      },
    });
    // The offer counts no hidden unit in full ASL (`move.firstFireCountsHidden`): it opens where a building qualifying for
    // the vehicle's road hex is one the card could let the DEFENDER hide a unit in, whether one is there or not (ASLRB A12.3,
    // A12.1 footnote 18).
    r.contribute({
      id: 'asl.street.firstFire',
      query: 'move.firstFireAvailable',
      ref: 'ASLRB A11.8, D7.211',
      apply(v, { side }, env) {
        if (v) return v;
        const hiddenToo = env.query('move.firstFireCountsHidden', {}, true);
        if (streetReactors(env, side).some((id) => hiddenToo || !isHidden(pieceOf(env, id)))) return true;
        const ms = moveState(env);
        return !hiddenToo && !!ms?.vehicle && !!ms.hex && hiddenSpotAmong(env, side, streetBuildings(env, hexOfLoc(ms.hex)));
      },
    });
  },
};
