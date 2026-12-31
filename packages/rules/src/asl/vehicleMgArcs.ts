import type { PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import type { FireAttackCtx } from '../sk1/fire';
import { T, pieceOf, setTags, sw } from '../sk1/status';
import { inMotion, isImmobile, isMovingTarget, isStunned, isWreck, vehicle } from '../sk3/status';
import { vehicleCcFp } from '../sk3/vehicleCc';
import type { MgArc } from '../sk3/vehicleMg';

/*
 * Where a vehicle MG may fire in full ASL (ASLRB D1.81-D1.83), beyond the Starter Kit's BMG/CMG/RMG/AAMG arcs (SK4 7.8):
 *
 * - D1.81 a hull Rear MG, the "R#" after the BMG FP, "may fire only at a target that lies ... within its rear hull Target
 *   Facing"; erratum J7 deletes "or in its own hex", so a hull RMG never fires at its own hex. An "R#" after the CMG FP is a
 *   turret RMG (D1.82), whatever the turret type: the KV-2 (Russian Vehicle Note 24) is NT for Case A yet has a turret.
 * - D1.82 a "CMG: VCA Only" CMG fires through the TCA and only within the VCA.
 * - D1.83 an AAMG with a restricted CA "must pay the applicable Case A penalty for changing TCA/VCA": "MG:VCA only" (German
 *   Multi-Applicable Vehicle Note P, the StuG IIIG) keeps it within the VCA, "MG: NA VCA" (Note J, the SPW 251/sMG and 251/10)
 *   out of it. The hull turns to bring it to bear and pays Case A (Q&A to D1.83, D3.12 & D3.51 (b)); it pays none when it
 *   bears without a turn (c), nor for a turn another weapon made (a), and it gives no end-of-phase CA change (d): the
 *   Starter Kit's `faceIllegal` already counts only the MA, BMG, CMG and RMG.
 *
 * - Russian Vehicle Note 47.2: the NKL-26's AAMG "may not fire into the 'rear' VCA"; 47.3: the RF-8's "may only fire at a
 *   non-Aerial target that lies within the area from the 'centerline' of the vehicle's port side Target Facing to the
 *   'centerline' of the starboard side Target Facing" (`VehicleDef.aamgArc`). Each turns the hull, paying Case A, to bear.
 *
 * The Starter Kit has no hull RMG on a turreted AFV, no "VCA Only" CMG fire and no restricted AAMG (SK4 7.8 is silent).
 *
 * D1.81: a Fixed BMG "must add a +1 DRM to its TH/IFT DR when firing at any moving target, including a moving vehicular
 * target (C.8)". The Starter Kit's +1 (SK4 7.8) reads a target moving in the MPh (`attack.moving`); full ASL adds a vehicle
 * that is a Moving Target outside its MPh: in Motion, or marked as having moved (C.8, `movingTarget`).
 *
 * D3.7 "MG/FT/IFE malfunctions on an Original IFT/CC DR of 12": a vehicle's Close Combat attack (A11.62) on an Original CC
 * DR of 12 malfunctions each MG it used, and its MA when its IFE was used. Repair is "by any inherent crew that is not
 * shocked or stunned": full ASL bars a Stunned crew too (SK4 7.2 names only Shocked and UK). "Repair of an AAMG requires a CE crew or Hero
 * Rider": the CE crew as in the Starter Kit (`repairIllegal`), the hero Rider by `asl/vehicleMgFirers.ts`.
 *
 * A11.61 "Any Immobile AFV is subject to a -1 CC DRM" (the Starter Kit chart's "vs. immobile AFV"): full ASL keeps it for an
 * Immobile (immobilized, bogged) AFV only. A Stunned or Shocked crew is A11.51's case, the -1 "vs any vehicle without
 * inherent manned functioning (e.g., Shock, stun ...) MG armament" (`sk3.cc.drm.no-mg`), not a second -1; an unarmored
 * vehicle takes A11.51's -3, not this one.
 */
export const aslVehicleMgArcsModule: RuleModule = {
  id: 'asl.vehicleMgArcs',
  requires: ['sk1.status'],
  install(r) {
    r.contribute({
      id: 'asl.vehicle.rmg-mount',
      query: 'vehicle.hullRmg',
      ref: 'ASLRB D1.81, D1.82',
      when: ({ vehicle: v }, env) => !!vehicle(env, pieceOf(env, v))?.rmgMount,
      apply: (_v, { vehicle: v }, env) => vehicle(env, pieceOf(env, v))?.rmgMount === 'hull',
    });
    r.contribute({
      id: 'asl.vehicle.mg-arc',
      query: 'vehicle.mgArc',
      ref: 'ASLRB D1.81-D1.83',
      apply: (arc, { vehicle: v, kind }, env): MgArc => {
        const d = vehicle(env, pieceOf(env, v));
        if (!d) return arc;
        // Erratum J7: a hull RMG fires only into its rear hull Target Facing.
        if (kind === 'rmg' && arc.arcs.includes('hullRear')) return { ...arc, ownHex: false };
        if (kind === 'cmg' && d.cmgVcaOnly) return { ...arc, arcs: [...arc.arcs, 'vca' as const] };
        if (kind === 'aamg' && d.aamgVcaOnly) return { ...arc, arcs: ['vca'] };
        if (kind === 'aamg' && d.aamgNotVca) return { ...arc, arcs: ['notVca'] };
        // Russian Vehicle Notes 47.2 ("RVCA & Aerial NA") and 47.3 ("R/S VCA & Aerial NA"): the Aerosans' AAMG.
        if (kind === 'aamg' && d.aamgArc === 'notRearVca') return { ...arc, arcs: ['notRearVca'] };
        if (kind === 'aamg' && d.aamgArc === 'sideCenterlines') return { ...arc, arcs: ['frontHalf'] };
        return arc;
      },
    });
    r.contribute({
      id: 'asl.drm.fixed-bmg-moving-vehicle',
      query: 'fire.drm',
      ref: 'ASLRB D1.81, C.8',
      label: '+1 Fixed Mount BMG vs a Moving Target vehicle',
      when: ({ attack }, env) => !attack.moving && fixedBmgFires(env, attack) && movingVehicleTarget(env, attack),
      apply: (v) => v + 1,
    });
    r.suppress<'cc.drm'>({
      id: 'asl.cc.immobile-afv',
      query: 'cc.drm',
      target: 'sk3.cc.drm.immobile',
      when: ({ targets }, env) => {
        const v = targets.length === 1 ? env.state.pieces[targets[0]!] : undefined;
        const d = v && vehicle(env, v);
        return !!d && (!!d.unarmored || !isImmobile(v!));
      },
    });
    r.contribute({
      id: 'asl.repair.stunned',
      query: 'vehicle.repairIllegal',
      ref: 'ASLRB D3.7',
      apply: (v, { vehicle: id }, env) => v ?? (env.state.pieces[id] && isStunned(env.state.pieces[id]!) ? 'A Stunned crew cannot repair (ASLRB D3.7)' : null),
    });
    r.on<{ side: SideId; attack: { attackers: PieceId[] }; dr: number }>({
      id: 'asl.vehicle.cc-malfunction',
      event: 'sk1.cc.attack',
      handler(ctx, ev) {
        const { attack, dr } = ev.payload;
        const v = attack.attackers.length === 1 ? ctx.state.pieces[attack.attackers[0]!] : undefined;
        if (dr !== 12 || !v || v.loc.kind !== 'hex' || !vehicle(ctx, v)) return;
        for (const id of vehicleCcFp(ctx, v).weapons) if (ctx.state.pieces[id] && !ctx.state.pieces[id]!.tags[T.malf]) setTags(ctx, id, { [T.malf]: true });
      },
    });
  },
};

/** Whether a Fixed Mount BMG is among an attack's parts (D1.81). */
function fixedBmgFires(env: QueryEnv, attack: FireAttackCtx): boolean {
  return attack.parts.some((p) => {
    const d = env.state.pieces[p.piece] && sw(env, pieceOf(env, p.piece));
    return !!d?.fixed && !!d.fixedMount;
  });
}

/** Whether a target of the attack is a vehicle that is a Moving Target (C.8): in Motion, or moved and not yet past its AFPh. */
function movingVehicleTarget(env: QueryEnv, attack: FireAttackCtx): boolean {
  return attack.targets.some((u) => {
    const p = env.state.pieces[u];
    return !!p && !!vehicle(env, p) && !isWreck(p) && (inMotion(p) || isMovingTarget(p));
  });
}
