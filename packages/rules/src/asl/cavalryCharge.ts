import { Layer, type Action, type Ctx, type PieceId, type QueryEnv, type RuleModule } from '@asl/engine';
import { hexOfLoc, isGroundLoc, locOf, type LocId } from '../common/location';
import { byId, statics } from '../common/pieces';
import { PHASE_DECISION } from '../common/turn';
import { FP, firerLos, type FireMode, type ResolveFireFn } from '../sk1/fire';
import { knownEnemyOccupantsAt } from '../sk1/known';
import { moveState, moveLoc } from '../sk1/moveState';
import { MOVE_BEFORE_RESUME, MOVE_FINISH, type MoveFinishFn, type MoveHoldFn } from '../sk1/movement';
import { T, inherentOf, isBroken, isPinned, pieceOf, setTags, smc } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { declareGallop, gallopIllegal, horseOf, isCavalry, isGalloping } from './cavalry';
import { isDisrupted } from './disruption';
import { isUnarmedDef } from './prisoners';
import { hexsideKindBetween } from './hexsideTerrain';
import { isWaterObstacle } from './water';
import { RIDER_BAIL_OUT } from './riders';

/*
 * The Cavalry Charge (ASLRB A13.6, A13.61; IFT "CX firer +1 [EXC: Cavalry Charge]"):
 * - "Cavalry may Charge a Known-enemy-occupied Location, provided it declares a Charge vs that Location while in the LOS of
 *   and at a range of ≥ three hexes from it, is Galloping (or declares a Gallop) when it declares the Charge, and can Gallop
 *   into that Location": `cav.charge { target, gallop? }` during the moving stack's MPh, every unit of it mounted; the
 *   target not in Charge-NA terrain (Terrain Chart note C: woods, even on a road, B13.4; hedge, marsh, crag, graveyard).
 * - "and pays three MF (simultaneously with the cost to enter the target Location) to make the attack": +3 on that entry,
 *   one expenditure (Q&A to A8.31 & A13.6), which may enter the enemy Location in the MPh (A4.14 EXC).
 * - "After undergoing all Defensive First Fire/Subsequent First Fire/FPF, it then (if still able) attacks its target(s)
 *   with TPBF ... neither halved for Mounted Fire nor penalized by the horse's CX status": once the entry's Defensive First
 *   Fire is done (`MOVE_BEFORE_RESUME`), the chargers still there and in Good Order (unpinned) attack the Location together
 *   (A13.6 "attacks separately unless moving as a stack ... in which case they attack together"); Mounted Fire is not applied
 *   while it resolves (`asl/cavalryFire.ts`); the Horse's CX is on the Horse (A13.36), never the Rider.
 * - "Thereafter it need not declare a further Charge during that MPh until it actually enters a new target hex": the
 *   record goes once the attack resolves; another `cav.charge` may follow.
 * - "After resolving its Charge attack, Cavalry may remain mounted in its current hex, dismount, or enter another Location
 *   ... provided it has sufficient MF remaining": the stack's move simply continues.
 * - A13.61 "A unit that declared a Charge in its MPh may not attack, etc., during the ensuing AFPh even if currently
 *   dismounted, and at the end of its MPh is marked with a Prep Fire counter": tag `charged` (gone at the next Player
 *   Turn), the AFPh refusal, and a Prep Fire marker when the MPh ends.
 * Not built: the CC counter A13.61 puts on Cavalry left in the enemy Location (the CCPh finds that Location as it finds any
 * other with both sides' units, so the marker would be a reminder only); a Charge declared as part of a Cavalry Wave (A13.62).
 */

export const CAV_CHARGE = 'asl.cav.charge';
export const CAV_CHARGE_EVENT = 'asl.cav.charge.attack';
export const CHARGED = 'charged';

export interface CavCharge {
  units: PieceId[];
  target: LocId;
  /** `declared` → `entered` (the target entered) → `attack` (its attack resolving). */
  phase: 'declared' | 'entered' | 'attack';
}
export type CavChargeAction = Action & { type: 'cav.charge'; target: LocId; gallop?: boolean };

/**
 * The Charge of the stack moving now. A record whose Cavalry no longer moves (all eliminated by Defensive First Fire, or its
 * MPh ended some way other than MOVE_FINISH) declares nothing: the next stack may declare its own (A13.6).
 */
export const chargeOf = (env: QueryEnv): CavCharge | null => {
  const c = (env.state.ext[CAV_CHARGE] as CavCharge | null | undefined) ?? null;
  const ms = moveState(env);
  return c && ms && c.units.some((u) => ms.units.includes(u)) ? c : null;
};

/** Why `unit` may not attack in this AFPh because it declared a Charge in the MPh (A13.61), or null. */
export function chargedAfphIllegal(env: QueryEnv, unit: PieceId): string | null {
  return env.state.phase === 'AFPh' && env.state.pieces[unit]?.tags[CHARGED] !== undefined ? 'A unit that declared a Charge may not attack in the AFPh (ASLRB A13.61)' : null;
}

/** Whether `part.firer` makes its Charge attack now (no Mounted Fire, A13.6). */
export const chargeAttacking = (env: QueryEnv, unit: PieceId): boolean => {
  const c = chargeOf(env);
  return !!c && c.phase === 'attack' && c.units.includes(unit);
};

const CHARGE_NA = ['woods', 'light-woods', 'marsh', 'crag', 'graveyard', 'brush', 'stream-deep', 'deep-stream'];

/** Why Cavalry may not Charge into `to`'s terrain (Terrain Chart note C; B13.4), or null. */
export function chargeTerrainIllegal(env: QueryEnv, to: LocId): string | null {
  const t = terrainOf(env, hexOfLoc(to));
  if (CHARGE_NA.some((n) => t.id === n || t.id.startsWith(`${n}-`))) return `Cavalry may not Charge into ${t.id} (ASLRB A13.6, Terrain Chart note C, B13.4)`;
  // A13.6 "can Gallop into that Location": Cavalry is NA in buildings and rubble (A13.3, Terrain Chart).
  if (t.building || t.id.startsWith('building') || t.id.startsWith('rubble')) return `Cavalry may not enter ${t.name}, so may not Charge into it (ASLRB A13.6, A13.3)`;
  if (isWaterObstacle(env, hexOfLoc(to))) return 'Cavalry may not Gallop into a Water Obstacle, so may not Charge into it (ASLRB A13.6, A13.36)';
  return null;
}

/** Why the moving stack may not declare a Charge against `target` now (A13.6), or null. */
export function chargeIllegal(env: QueryEnv, target: LocId, gallop = false): string | null {
  if (env.state.phase !== 'MPh') return 'A Charge is declared in the MPh (ASLRB A13.6)';
  const ms = moveState(env);
  if (!ms || !ms.hex || ms.vehicle) return 'Only a moving stack of Cavalry Charges (ASLRB A13.6)';
  if (!ms.units.length || !ms.units.every((u) => isCavalry(env, u))) return 'Every unit of the moving stack must be mounted to Charge (ASLRB A13.6)';
  if (chargeOf(env)) return 'A Charge is already declared: enter its target first (ASLRB A13.6)';
  // A Charge is made Galloping (A13.6): a Gallop that may not be declared here (Deep Snow off a plowed road, E3.733) bars a
  // Charge at any target, so it is told before what concerns the target (its LOS, range, terrain).
  for (const h of new Set(ms.units.map((u) => horseOf(env, u)!))) {
    if (isGalloping(pieceOf(env, h))) continue;
    if (!gallop) return 'Charging Cavalry must be Galloping: declare the Gallop with the Charge (ASLRB A13.6)';
    const why = gallopIllegal(env, h);
    if (why) return why;
  }
  if (!isGroundLoc(target)) return 'Cavalry Charges a ground-level Location (ASLRB A13.3)';
  if (knownEnemyOccupantsAt(env, target, env.state.attacker).length === 0) return 'A Charge is declared against a Known-enemy-occupied Location (ASLRB A13.6)';
  const from = moveLoc(ms);
  if (statics(env).map.distance(ms.hex, hexOfLoc(target)) < 3) return 'A Charge is declared at a range of three hexes or more (ASLRB A13.6)';
  if (!firerLos(env, from!, { target }).clear) return 'A Charge is declared against a Location in LOS (ASLRB A13.6)';
  const terrain = chargeTerrainIllegal(env, target);
  if (terrain) return terrain;
  return null;
}

function setCharge(ctx: Ctx, c: CavCharge | null) {
  ctx.emit(CAV_CHARGE, { record: c });
}

/**
 * Units of a Cavalry Wave (A13.62) that entered their Charge target by Impulse: their Charge attack comes after that
 * Location's Impulse-end Defensive First Fire, as a moving stack's does (`MOVE_BEFORE_RESUME`).
 */
export function chargeEntered(ctx: Ctx, units: PieceId[], target: LocId) {
  setCharge(ctx, { units: [...units].sort(), target, phase: 'entered' });
}

/** A Charging squad Deployed under fire (A13.511): its second HS Charges with it (A13.6 EX). */
export function chargeRiderSwap(ctx: Ctx, sq: PieceId, second: PieceId) {
  const c = ctx.state.ext[CAV_CHARGE] as CavCharge | undefined;
  if (c && c.units.includes(sq) && !c.units.includes(second)) setCharge(ctx, { ...c, units: [...c.units, second].sort() });
}

/** Resolve the pending Charge attack (A13.6): the chargers still in the target and able attack it together. */
function resolveCharge(ctx: Ctx, c: CavCharge) {
  // A unit that Bailed Out may not fire further during that phase (D6.24).
  const able = c.units.filter((u) => {
    const p = ctx.state.pieces[u];
    return !!p && p.loc.kind === 'hex' && locOf(ctx.state, p) === c.target && !isBroken(p) && !isPinned(p) && p.tags[RIDER_BAIL_OUT] === undefined;
  });
  const enemy = knownEnemyOccupantsAt(ctx, c.target, ctx.state.attacker);
  if (!able.length || !enemy.length) {
    ctx.emit(CAV_CHARGE_EVENT, { units: c.units, target: c.target, attacked: false });
    setCharge(ctx, null);
    return;
  }
  // A leader Charging with the stack directs its attack (A7.531: "any one attacking unit or FG per Player Turn" in his
  // Location; A13.6 bars only the Mounted Fire halving and the horse's CX): he adds his leadership DRM, not FP.
  const directors = able.filter((u) => !!smc(ctx, pieceOf(ctx, u)) && !inherentOf(ctx, pieceOf(ctx, u)));
  const firers = able.filter((u) => !directors.includes(u));
  // Leaders alone have no FP to attack with (A13.6 "attacks its target(s) with TPBF/MOL—(if available)"): no attack.
  if (!firers.length) {
    ctx.emit(CAV_CHARGE_EVENT, { units: able, target: c.target, attacked: false, noFp: true });
    setCharge(ctx, null);
    for (const u of able) if (ctx.state.pieces[u]?.loc.kind === 'hex') setTags(ctx, u, { [T.fire]: 'prep' });
    return;
  }
  setCharge(ctx, { ...c, units: able, phase: 'attack' });
  const mode: FireMode = 'bounding';
  ctx.emit(CAV_CHARGE_EVENT, { units: able, target: c.target, attacked: true });
  ctx.proc<ResolveFireFn>(FP.resolve)(ctx, { units: firers, sw: [], target: c.target, ...(directors.length ? { directors } : {}) }, mode);
  setCharge(ctx, null);
  // A13.61: a Prep Fire counter as the reminder (not the Bounding First Fire marker of the attack itself).
  for (const u of able) if (ctx.state.pieces[u]?.loc.kind === 'hex') setTags(ctx, u, { [T.fire]: 'prep' });
}

export const aslCavalryChargeModule: RuleModule = {
  id: 'asl.cavalryCharge',
  ref: 'ASLRB A13.6, A13.61',
  summary: 'The Cavalry Charge: declared at three hexes or more in LOS while Galloping, +3 MF on entry, a TPBF attack after Defensive First Fire, no AFPh.',
  requires: ['asl.cavalry', 'asl.cavalryFire'],
  install(r) {
    r.event<{ record: CavCharge | null }>({
      type: CAV_CHARGE,
      apply(s, e) {
        if (e.record) s.ext[CAV_CHARGE] = e.record;
        else delete s.ext[CAV_CHARGE];
      },
    });
    r.event({ type: CAV_CHARGE_EVENT, apply() {} });

    r.action<CavChargeAction>({
      type: 'cav.charge',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const ms = moveState(env);
        if (env.state.phase !== 'MPh' || !ms?.hex || ms.vehicle || !ms.units.length || !ms.units.every((u) => isCavalry(env, u)) || chargeOf(env)) return [];
        const locs = new Set<LocId>();
        for (const p of Object.values(env.state.pieces)) if (p.side !== env.state.attacker && p.loc.kind === 'hex') locs.add(locOf(env.state, p)!);
        const out: CavChargeAction[] = [];
        for (const target of [...locs].sort()) {
          const galloping = ms.units.every((u) => isGalloping(pieceOf(env, horseOf(env, u)!)));
          if (!chargeIllegal(env, target, !galloping)) out.push({ type: 'cav.charge', target, ...(galloping ? {} : { gallop: true }) } as CavChargeAction);
        }
        return out;
      },
      validate: (env, a) => chargeIllegal(env, a.target, !!a.gallop),
      resolve(ctx, a) {
        const ms = moveState(ctx)!;
        if (a.gallop) for (const h of [...new Set(ms.units.map((u) => horseOf(ctx, u)!))].sort()) if (!isGalloping(pieceOf(ctx, h))) declareGallop(ctx, h);
        const units = [...moveState(ctx)!.units].sort();
        for (const u of units) setTags(ctx, u, { [CHARGED]: true });
        setCharge(ctx, { units, target: a.target, phase: 'declared' });
      },
    });

    // A13.35: Cavalry enters an enemy-occupied Location in the MPh only if every Known enemy unit there is Unarmed or
    // Disrupted (concealed units are not Known, A12.15), or by a Charge; never by Infantry OVR, recapture or any other
    // Infantry permission (A4.15 is for Infantry MMC).
    r.contribute({
      id: 'asl.cav.enemyEntry',
      query: 'move.enemyEntryAllowed',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.35',
      apply: (v, { ms, to }, env) => {
        if (!ms.units.some((u) => isCavalry(env, u))) return v;
        if (chargeOf(env)?.target === to) return true;
        const enemy = knownEnemyOccupantsAt(env, to, env.state.attacker);
        return enemy.length > 0 && enemy.every((p) => isUnarmedDef(env, p) || isDisrupted(p));
      },
    });
    // The target may be entered in the MPh (A4.14 EXC), for three MF more, one expenditure.
    r.contribute({
      id: 'asl.cav.charge.entry',
      query: 'move.enemyEntryAllowed',
      ref: 'ASLRB A13.6, A4.14',
      apply: (v, { to }, env) => v || chargeOf(env)?.target === to,
    });
    r.contribute({
      id: 'asl.cav.charge.cost',
      query: 'move.stepCost',
      ref: 'ASLRB A13.6',
      label: '+3 MF Cavalry Charge',
      when: ({ to }, env) => chargeOf(env)?.phase === 'declared' && chargeOf(env)!.target === to,
      apply: (v) => v + 3,
    });
    r.contribute({
      id: 'asl.cav.charge.gallopOnly',
      query: 'move.stepIllegal',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.6',
      apply: (v, { ms, to }, env) => {
        if (v || chargeOf(env)?.target !== to) return v;
        // Terrain Chart note C: no Charge across a hedge hexside.
        if (ms.hex && hexsideKindBetween(env, ms.hex, hexOfLoc(to)) === 'hedge') return 'Cavalry may not Charge across a hedge (ASLRB A13.6, Terrain Chart note C)';
        return chargeTerrainIllegal(env, to);
      },
    });
    r.on<{ id: PieceId }>({
      id: 'asl.cav.charge.entered',
      event: 'piece.moved',
      handler(ctx, e) {
        const c = chargeOf(ctx);
        if (!c || c.phase !== 'declared' || !c.units.includes(e.payload.id)) return;
        const p = ctx.state.pieces[e.payload.id];
        if (p?.loc.kind === 'hex' && locOf(ctx.state, p) === c.target) setCharge(ctx, { ...c, phase: 'entered' });
      },
    });

    // After the entry's Defensive First Fire: the Charge attack, then the move goes on.
    r.procedure<MoveHoldFn>(MOVE_BEFORE_RESUME, (next) => (ctx) => {
      const c = chargeOf(ctx);
      if (c?.phase === 'entered') resolveCharge(ctx, c);
      return next!(ctx);
    });

    // A Charge declared but never carried through ends with its stack's move (the declaration need not be carried out).
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      next!(ctx);
      if (ctx.state.ext[CAV_CHARGE]) setCharge(ctx, null);
    });

    // A13.61: no attack in the ensuing AFPh.
    r.contribute({
      id: 'asl.cav.charge.noAfph',
      query: 'fire.illegal',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.61',
      apply: (v, { decl, mode }, env) => {
        if (v || mode !== 'advancing') return v;
        const firers = [...decl.units, ...decl.sw.map((w) => env.state.pieces[w]).flatMap((p) => (p?.loc.kind === 'held' ? [p.loc.by] : []))];
        return firers.some((u) => env.state.pieces[u]?.tags[CHARGED] !== undefined) ? 'A unit that declared a Charge may not attack in the AFPh (ASLRB A13.61)' : null;
      },
    });

    r.on<{ phase: string }>({
      id: 'asl.cav.charge.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, e) {
        if (e.payload.phase !== 'MPh') return;
        if (ctx.state.ext[CAV_CHARGE]) setCharge(ctx, null);
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[CHARGED] !== undefined && x.loc.kind === 'hex').sort(byId)) setTags(ctx, p.id, { [T.fire]: 'prep' });
      },
    });
    r.on({
      id: 'asl.cav.charge.turn',
      event: 'turn.playerTurn',
      handler(ctx) {
        for (const p of Object.values(ctx.state.pieces).filter((x) => x.tags[CHARGED] !== undefined).sort(byId)) setTags(ctx, p.id, { [CHARGED]: null });
      },
    });
  },
};
