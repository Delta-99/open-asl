import type { PieceId, QueryEnv, RuleModule } from '@asl/engine';
import { byId, hexOf, statics } from '../common/pieces';
import { pieceOf, setTags } from '../sk1/status';
import { facingOf } from '../sk3/facing';
import { isCe, vcaOf, vehicle } from '../sk3/status';
import type { MgArc } from '../sk3/vehicleMg';
import { secondaryAamgDefId } from '../sk3/vehicles';
import { OP, type ResolveHitFn } from '../sk2/ordnance';
import { aspectHit } from '../sk3/toKill';
import { unarmoredOrdnanceHit } from './trucks';

/*
 * The LVT4's ramp (U.S. Vehicle Note 51, `VehicleDef.rampPassengers`):
 * - "An LVT4 must be CE to (un)load any type of Passenger(s)."
 * - "if an LVT4 has (un)loaded Passenger(s) during the current MPh, its rear Target Facing is treated as unarmored vs all
 *   Defensive First Fire attacks that can affect it through that Target Facing": tag `rampOpen` (set as Passengers board or
 *   unload in its MPh, off when the MPh ends), and Defensive First Fire on the IFT whose every firer lies in its rear Target
 *   Facing attacks it as unarmored (A7.308, `vehicle.unarmoredAspect`).
 * - "The MA AAMG may fire only at a target that lies within the VCA, but the secondary AA-MMG may not fire thusly within the
 *   VCA [EXC to both: during CC]. One secondary AA-MMG may fire at a target that lies between one border of the VCA and the
 *   hexspine-defined centerline of the 'rear' VCA, while the other ... only on the 'other side'": the MA AAMG `vca`, the
 *   first secondary (`.aamg2`) `port`, the second (`.aamg3`) `starboard` (`vehicle.mgArc`; Close Combat has no arc).
 * - U.S. Vehicle Note T: "The Bog DRM for ground specified as 'soft, mud, or snow-covered' (D8.21) does not apply to an
 *   LVT": `asl/bogDrm.ts`'s ground line is suppressed for any LVT (the Deep Snow line is a separate D8.21 line and stays).
 * - A Gun or vehicle as its Passenger (the Note 51 PP table, loading by the C10.11-.12 hooking procedure, a vehicle driven
 *   aboard, SURVIVAL): `asl/lvt4Cargo.ts`.
 * - C7.31 "An AFV hit in an unarmored Target Facing/Aspect by ordnance is treated as an unarmored vehicle, including use of
 *   the appropriate Unarmored Vehicle TK# [EXC: an Area Target Type hit; 3.332]": a Defensive First Fire Vehicle Target Type
 *   hit in the open rear Target Facing (either Aspect) goes to `unarmoredOrdnanceHit`, as a Partially Armored AFV's does.
 */

/** Vehicle tag: the LVT4 (un)loaded Passengers this MPh (U.S. Vehicle Note 51); off when the MPh ends. */
export const RAMP_OPEN = 'rampOpen';

const rampVehicle = (env: QueryEnv, id: PieceId): boolean => {
  const p = env.state.pieces[id];
  return !!p && !!vehicle(env, p)?.rampPassengers;
};
const ceBar = (env: QueryEnv, id: PieceId): string | null => (rampVehicle(env, id) && !isCe(pieceOf(env, id)) ? 'The LVT4 must be CE to (un)load Passengers (U.S. Vehicle Note 51)' : null);

/** Whether every part of `attack` fires from `vehicle`'s rear Target Facing (hull). */
function throughRear(env: QueryEnv, id: PieceId, hexes: string[]): boolean {
  const v = pieceOf(env, id);
  const at = hexOf(env.state, v);
  const map = statics(env).map;
  const a = at ? map.hex(at) : undefined;
  if (!a || !hexes.length) return false;
  return hexes.every((h) => {
    const f = map.hex(h);
    if (!f || h === at) return false;
    const facing = env.query('vehicle.hitFacing', { vehicle: id, from: h, location: 'hull' }, facingOf(a.cube, vcaOf(v), f.cube, { front: 1, side: 1, rear: 1 }));
    return facing === 'rear';
  });
}

export const aslLvt4Module: RuleModule = {
  id: 'asl.lvt4',
  ref: 'U.S. Vehicle Note 51',
  summary: 'LVT4: CE to (un)load Passengers; its rear Target Facing unarmored to Defensive First Fire (IFT and ordnance) after (un)loading in its MPh.',
  requires: ['asl.passengers', 'asl.bogDrm'],
  install(r) {
    r.suppress<'vehicle.bogDrm'>({
      id: 'asl.lvt.noGroundBogDrm',
      query: 'vehicle.bogDrm',
      target: 'asl.bog.ground',
      ref: 'U.S. Vehicle Note T',
      when: ({ vehicle: id }, env) => /^LVT/.test(vehicle(env, pieceOf(env, id))?.name ?? ''),
    });
    r.contribute({
      id: 'asl.lvt4.aamgArcs',
      query: 'vehicle.mgArc',
      ref: 'U.S. Vehicle Note 51',
      apply(arc, { vehicle: id, kind, mg }, env): MgArc {
        const d = rampVehicle(env, id) ? vehicle(env, pieceOf(env, id)) : null;
        if (!d || kind !== 'aamg') return arc;
        const def = mg ? env.state.pieces[mg]?.defId : undefined;
        if (def === secondaryAamgDefId(d.id, 0)) return { ...arc, arcs: ['port'] };
        if (def === secondaryAamgDefId(d.id, 1)) return { ...arc, arcs: ['starboard'] };
        return { ...arc, arcs: ['vca'] };
      },
    });
    r.contribute({ id: 'asl.lvt4.ceBoard', query: 'vehicle.boardIllegal', ref: 'U.S. Vehicle Note 51', apply: (v, { vehicle: id }, env) => v ?? ceBar(env, id) });
    r.contribute({ id: 'asl.lvt4.ceUnload', query: 'vehicle.unloadIllegal', ref: 'U.S. Vehicle Note 51', apply: (v, { vehicle: id }, env) => v ?? ceBar(env, id) });
    for (const event of ['asl.passengers.boarded', 'asl.passengers.unloaded'])
      r.on<{ vehicle: PieceId }>({
        id: `asl.lvt4.ramp.${event}`,
        event,
        handler(ctx, ev) {
          const id = ev.payload.vehicle;
          const v = ctx.state.pieces[id];
          if (ctx.state.phase !== 'MPh' || !v || v.side !== ctx.state.attacker || !rampVehicle(ctx, id) || v.tags[RAMP_OPEN] === true) return;
          setTags(ctx, id, { [RAMP_OPEN]: true });
        },
      });
    r.on<{ phase: string }>({
      id: 'asl.lvt4.rampClosed',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'MPh') return;
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[RAMP_OPEN] !== undefined).sort(byId)) setTags(ctx, p.id, { [RAMP_OPEN]: null });
      },
    });
    // C7.31: a Defensive First Fire ordnance hit (Vehicle Target Type) in the open rear Target Facing.
    r.procedure<ResolveHitFn>(OP.resolveHit, (next) => (ctx, sc, hit, targets, results) => {
      const vid = sc.targetVehicle;
      const dff = sc.mode === 'first' || sc.mode === 'subsequentFirst' || sc.mode === 'fpf';
      if (dff && sc.shot.targetType === 'VTT' && hit.hit && vid && ctx.state.pieces[vid]?.tags[RAMP_OPEN] === true && rampVehicle(ctx, vid)) {
        const a = aspectHit(ctx, vid, sc.hex, hit.dice, hit.ch, sc.loc ?? sc.hex, hit);
        if (a.facing === 'rear') return unarmoredOrdnanceHit(ctx, sc, hit, results);
      }
      return next?.(ctx, sc, hit, targets, results) ?? [];
    });
    r.contribute({
      id: 'asl.lvt4.openRear',
      query: 'vehicle.unarmoredAspect',
      ref: 'U.S. Vehicle Note 51',
      apply(v, { attack, vehicle: id }, env) {
        if (v || attack.ordnance || env.state.pieces[id]?.tags[RAMP_OPEN] !== true) return v;
        if (attack.mode !== 'first' && attack.mode !== 'subsequentFirst' && attack.mode !== 'fpf') return false;
        return throughRear(env, id, attack.parts.map((p) => p.hex));
      },
    });
  },
};
