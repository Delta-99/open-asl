import { Layer, type Ctx, type Piece, type PieceId, type QueryEnv, type RuleModule } from '@asl/engine';
import { defOf, isPersonnelDef, otherSide, personnelAt, statics } from '../common/pieces';
import { locOf } from '../common/location';
import { FP, ffmoApplies, ffnamApplies, type ApplyResultFn, type FireAttackCtx } from '../sk1/fire';
import { P as MP, type RandomSelectFn, type UnitFn } from '../sk1/morale';
import { isBroken, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { splitSquad } from '../sk1/setupDeploy';
import { byId, swHeldBy } from '../common/pieces';
import { bailOutFrom } from './riders';
import { maxKia, vehicleLineKill } from './trucks';
import { chargeAttacking, chargeRiderSwap } from './cavalryCharge';
import { moveState } from '../sk1/moveState';
import type { MoveState } from '../sk1/movement';
import { CAV_HORSE, horseDef, horseOf, horsesAt, isCavalry, ridersOf } from './cavalry';

/*
 * Cavalry under fire and firing (ASLRB A13.4-A13.52):
 * - A13.4 "Cavalry FP is halved as Mounted Fire except in CC or a Charge" (IFT: "By non-Charging-Cavalry"); "Cavalry cannot
 *   use SW [EXC: MOL; Thrown DC], cannot use Assault/Spraying Fire, and cannot place SMOKE".
 * - A13.5 "Cavalry is always subject to a -2 IFT (or ordnance TH) DRM when fired upon [EXC: minefield attack]. However,
 *   this DRM is not cumulative with the FFMO/FFNAM DRM." The TH DRM applies to an Infantry Target Type shot at a Location
 *   whose Known enemy Personnel are all Cavalry.
 * - A13.51 "Horses have no inherent Morale Level and are not affected by MC. If Cavalry breaks, it must Bail Out (D6.24);
 *   its Horse counter is considered to have bolted or been destroyed and is removed from play [EXC: if any of the Cavalry on
 *   that Horse counter remain mounted, a Horse counter just sufficient in size to carry the unbroken Cavalry remains in
 *   play]". Within an IFT attack the breaks wait for every MC/Reduction of that attack (as A13.511's Bail Out does): only
 *   then is it known which Riders stay unbroken; the Horse is replaced by the smallest counter that carries them (A13.32),
 *   or bolts, and the broken Riders Bail Out.
 * - A13.511 Horses, mounted or not, are attacked on the ★ Vehicle line at the same time as fire on their Riders, with the
 *   same DR but no -2 Cavalry DRM and no FFMO/FFNAM; below the Kill number up to the column's highest KIA# Horses are
 *   eliminated (Random Selection), equal to it one Horse is Casualty Reduced (a squad Horse to a HS Horse; any other
 *   eliminated, Q&A to A13.511); the Rider of an eliminated horse Bails Out after the attack's own checks.
 * - A13.52 "Cavalry and horses do not take PTC/LLMC/LLTC, and are not subject to Pin/Heat-of-Battle results" (`morale.exempt`).
 *   A Leader Loss check is a result of the leader's loss, judged when he is lost: a unit mounted then takes none, even if
 *   it Bails Out before the checks are taken (`leaderLoss.only`). A13.511 puts the Bail Out after "all MC/Reduction caused
 *   by that same attack", and the A13.6 EX's 4-4-7 "takes no LLTC/LLMC (13.52)" for the 8-0 lost beside it.
 * - A13.511 "If a squad Horse-counter is Reduced, randomly determine which HS Horse-counter each SMC-Rider/SW was Riding; if
 *   the squad Riding that Horse counter is unaffected by that attack, it immediately Deploys in order to have one of its HS
 *   (randomly determined) Bail Out." A dr 1-3 puts a SMC Rider (with his SW) or the squad's SW on the lost HS Horse: the SMC
 *   Bails Out; the squad's SW go with the HS that Bails Out. A squad the attack broke (it Bailed Out, A13.51), Reduced or
 *   eliminated is affected: it does not Deploy (a Reduced squad is a HS, which the HS Horse carries).
 */

export const HORSE_LINE_EVENT = 'asl.cav.horseLine';
export interface HorseLineEvent {
  /** The attacked Location. */
  loc: string;
  horses: PieceId[];
  column: number;
  kill: number;
  dr: number;
  eliminated: PieceId[];
  reduced: PieceId | null;
}


/** The Horse counter a Reduced squad Horse becomes (A13.511): the HS Horse of the same set. */
const reducedHorse = (defId: string) => defId.replace(/3$/, '2');

/**
 * Riders who Bailed Out of the moving Cavalry stack (D6.24 "unable to move ... further during that phase") leave it: they
 * stay where they stand, among its `stopped` units (still First Fire targets in that Location, A8.14), and the move goes on
 * with those still mounted.
 */
function leaveMove(ctx: Ctx, ids: PieceId[]) {
  const ms = moveState(ctx);
  if (!ms || ms.vehicle || !ids.some((u) => ms.units.includes(u))) return;
  const units = ms.units.filter((u) => !ids.includes(u));
  const stopped = [...new Set([...(ms.stopped ?? []), ...ids.filter((u) => ms.units.includes(u))])];
  ctx.emit('sk1.move.state', { state: { ...ms, units, stopped, ...(units.length ? {} : { halted: true, ending: true }) } satisfies MoveState });
}

/** Bail Out from a Horse (D6.24), and out of the moving stack. */
function bailOffHorse(ctx: Ctx, horse: PieceId, ids: PieceId[], cause: string) {
  bailOutFrom(ctx, horse, ids, cause, (c, out) => {
    for (const u of out) setTags(c, u, { [CAV_HORSE]: null });
    leaveMove(c, out);
  });
}

/**
 * Remove `horse` (`reason`: why the Horse itself is gone) and have each of `riders` still on it Bail Out (`cause`: why they
 * do; A13.51, A13.511, D6.24).
 */
function loseHorse(ctx: Ctx, horse: PieceId, riders: PieceId[], reason: string, cause: string) {
  if (ctx.state.pieces[horse]?.loc.kind === 'hex') ctx.emit('piece.eliminated', { id: horse, reason });
  const on = riders.filter((u) => ctx.state.pieces[u]?.tags[CAV_HORSE] === horse && ctx.state.pieces[u]?.loc.kind === 'hex');
  if (on.length) bailOffHorse(ctx, horse, on, cause);
}

/**
 * A moving (and Charging) squad Deployed by A13.511: the HS that keeps the squad's id may be the one that Bails Out, so the
 * other HS takes the squad's place in the move (its MF spent and allowance) and in its Charge (A13.6 EX: "The remaining
 * Cavalry HS pays four MF ... and enters K5").
 */
function moveDeployed(ctx: Ctx, sq: PieceId, second: PieceId) {
  const ms = moveState(ctx);
  if (!ms || ms.vehicle || !ms.units.includes(sq)) return;
  const copy = <T,>(rec: Record<PieceId, T> | undefined) => (rec && rec[sq] !== undefined ? { ...rec, [second]: rec[sq]! } : rec);
  ctx.emit('sk1.move.state', {
    state: { ...ms, units: [...ms.units, second].sort(), spent: copy(ms.spent)!, allowance: copy(ms.allowance)!, ...(ms.started ? { started: [...ms.started, second].sort() } : {}) } satisfies MoveState,
  });
  chargeRiderSwap(ctx, sq, second);
}

/** A13.511: the squad Horse `horse` was Reduced to a HS Horse; the Riders of the lost half Bail Out. */
function splitReducedHorse(ctx: Ctx, horse: PieceId, riders: PieceId[], before: Map<PieceId, { defId: string; broken: boolean }>) {
  const cause = 'its squad Horse was Reduced (ASLRB A13.511)';
  const on = (u: PieceId) => ctx.state.pieces[u]?.loc.kind === 'hex' && ctx.state.pieces[u]!.tags[CAV_HORSE] === horse;
  const lostHalf = (what: PieceId) => ctx.roll(`which HS Horse ${what} was Riding (ASLRB A13.511)`, 1).total <= 3;
  const smcs = riders.filter((u) => on(u) && !!smc(ctx, pieceOf(ctx, u))).sort();
  const lostSmc = smcs.filter((u) => lostHalf(u));
  if (lostSmc.length) bailOffHorse(ctx, horse, lostSmc, cause);
  for (const sq of riders.filter((u) => on(u) && mmc(ctx, pieceOf(ctx, u))?.kind === 'squad').sort()) {
    const was = before.get(sq);
    const p = pieceOf(ctx, sq);
    if (!was || was.defId !== p.defId || was.broken || isBroken(p) || !mmc(ctx, p)!.reducesTo) continue;
    const lostSw = swHeldBy(ctx.state, sq).sort(byId).map((w) => w.id).filter((w) => lostHalf(w));
    let second = `${sq}.d`;
    for (let i = 2; ctx.state.pieces[second]; i++) second = `${sq}.d${i}`;
    splitSquad(ctx, sq, second);
    moveDeployed(ctx, sq, second);
    const out = ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, [sq, second].sort(), 1, 'the HS that Bails Out (ASLRB A13.511)')[0]!;
    for (const w of lostSw) if (ctx.state.pieces[w]?.loc.kind === 'held') ctx.emit('piece.moved', { id: w, loc: { kind: 'held', by: out } });
    bailOffHorse(ctx, horse, [out], cause);
  }
}

/** Breaks of mounted units held until the attack resolving now has made all its MC (A13.51, A13.511), by `Ctx`. */
const heldBreaks = new WeakMap<Ctx, { unit: PieceId; horse: PieceId }[]>();

/** The Horse counter size that just carries `units` (A13.32, A13.51 EXC): 1, 2 or 3. */
function sizeFor(env: QueryEnv, units: PieceId[]): number {
  const ps = units.map((u) => pieceOf(env, u));
  const mmcs = ps.filter((p) => !smc(env, p));
  if (mmcs.some((p) => mmc(env, p)?.kind === 'squad')) return 3;
  const smcs = ps.length - mmcs.length;
  if (mmcs.length) return smcs > 4 ? 3 : 2;
  return smcs <= 2 ? 1 : smcs <= 4 ? 2 : 3;
}

/**
 * A13.51: Riders of `horse` broke. If some Rider stays mounted and unbroken the Horse stays, made just big enough for them
 * (EXC); else it bolts. The broken Riders Bail Out (D6.24).
 */
function brokeOffHorse(ctx: Ctx, horse: PieceId, broke: PieceId[]) {
  const h = ctx.state.pieces[horse];
  const on = broke.filter((u) => ctx.state.pieces[u]?.tags[CAV_HORSE] === horse && ctx.state.pieces[u]?.loc.kind === 'hex').sort();
  if (!h || h.loc.kind !== 'hex') {
    if (on.length) bailOffHorse(ctx, horse, on, 'Cavalry broke (ASLRB A13.51)');
    return;
  }
  const keep = ridersOf(ctx, horse).filter((u) => !on.includes(u) && !isBroken(pieceOf(ctx, u)));
  if (!keep.length) ctx.emit('piece.eliminated', { id: horse, reason: 'its Rider broke: the horse bolted (ASLRB A13.51)' });
  else {
    const need = sizeFor(ctx, keep);
    const d = horseDef(ctx, horse);
    const smaller = h.defId.replace(/\d$/, String(need));
    // A scenario without the smaller Horse counter keeps the one it has.
    if (d && need < d.size && statics(ctx).counters[smaller]) ctx.emit('piece.replaced', { id: horse, defId: smaller, from: h.defId, reason: 'bolted' });
  }
  if (on.length) bailOffHorse(ctx, horse, on, 'Cavalry broke (ASLRB A13.51)');
}

/** The Horses `attack` reaches: those in its target Location (A13.511 "mounted or not"). */
function horsesHit(env: QueryEnv, attack: FireAttackCtx): Piece[] {
  if (attack.mine) return [];
  return horsesAt(env, attack.target).filter((h) => h.side !== attack.side);
}

export const aslCavalryFireModule: RuleModule = {
  id: 'asl.cavalryFire',
  ref: 'ASLRB A13.4-A13.52',
  summary: 'Cavalry fire and vulnerability: Mounted Fire, no SW, the -2 DRM, Horses on the ★ Vehicle line, Bail Out on breaking, no Pin/PTC/LLMC/HoB.',
  requires: ['asl.cavalry', 'asl.riders', 'asl.trucks'],
  install(r) {
    r.event({ type: HORSE_LINE_EVENT, apply() {} });

    // A13.4 Mounted Fire.
    r.contribute({
      id: 'asl.cav.mountedFire',
      query: 'fire.partFp',
      layer: 200,
      ref: 'ASLRB A13.4',
      label: '½ Mounted Fire (Cavalry, ASLRB A13.4)',
      when: ({ part }, env) => part.kind !== 'mol' && isCavalry(env, part.firer) && !chargeAttacking(env, part.firer),
      apply: (v) => v / 2,
    });
    r.contribute({
      id: 'asl.cav.noSw',
      query: 'fire.illegal',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.4',
      apply: (v, { decl }, env) => {
        if (v) return v;
        for (const w of decl.sw) {
          const p = env.state.pieces[w];
          const by = p?.loc.kind === 'held' ? p.loc.by : null;
          if (by && isCavalry(env, by)) return 'Cavalry cannot use SW (ASLRB A13.4)';
        }
        return null;
      },
    });
    r.contribute({ id: 'asl.cav.noAssaultFire', query: 'unit.assaultFire', layer: Layer.Clamp, ref: 'ASLRB A13.4', apply: (v, { unit }, env) => v && !isCavalry(env, unit) });

    // A13.5: Cavalry's -2 "is not cumulative with the FFMO/FFNAM DRM": a target Location holding only Cavalry has no FFNAM/FFMO in the
    // attack's DRM at all (a mixed one keeps them for the others, and the Cavalry's -2 below cancels them for it).
    r.contribute({
      id: 'asl.cav.noFfnam',
      query: 'move.noFfnamFfmo',
      ref: 'ASLRB A13.5',
      apply: (v, { targets }, env) => v || targets.every((u) => isCavalry(env, u)),
    });
    // A13.5 the -2, in place of FFMO/FFNAM.
    r.contribute({
      id: 'asl.cav.target',
      query: 'fire.unitDrm',
      ref: 'ASLRB A13.5',
      label: '-2 vs Cavalry (no FFMO/FFNAM)',
      when: ({ attack, unit }, env) => !attack.mine && isCavalry(env, unit),
      apply: (v, { attack }, env) => v - 2 + Number(ffnamApplies(attack)) + Number(ffmoApplies(env, attack)),
    });
    r.contribute({
      id: 'asl.cav.targetTh',
      query: 'ordnance.thDrm',
      ref: 'ASLRB A13.5, C6',
      label: '-2 vs Cavalry',
      when: (sc, env) => {
        if (sc.shot.targetType !== 'ITT') return false;
        const enemy = otherSide(env.state, sc.side);
        const there = Object.values(env.state.pieces).filter((p) => p.side === enemy && p.loc.kind === 'hex' && locOf(env.state, p) === sc.target && isPersonnelDef(defOf(env, p)));
        return there.length > 0 && there.every((p) => isCavalry(env, p.id));
      },
      apply: (v) => v - 2,
    });

    // A13.52.
    r.contribute({ id: 'asl.cav.moraleExempt', query: 'morale.exempt', ref: 'ASLRB A13.52, A15.1', apply: (v, { unit }, env) => v || isCavalry(env, unit) });
    // A13.52: the units mounted when the leader is lost take no Leader Loss check for him, even once they have Bailed Out.
    r.contribute({
      id: 'asl.cav.noLeaderLoss',
      query: 'leaderLoss.only',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.52, A13.511',
      apply: (v, { unit }, env) => {
        const p = env.state.pieces[unit];
        const loc = p && locOf(env.state, p);
        if (!loc) return v;
        const here = personnelAt(env, loc, p.side).filter((x) => x.id !== unit);
        const mounted = new Set(here.filter((x) => isCavalry(env, x.id)).map((x) => x.id));
        if (!mounted.size) return v;
        return (v ?? here.map((x) => x.id)).filter((id) => !mounted.has(id));
      },
    });
    // ...so a MC passed with a Final DR equal to its Morale pins nothing and is a plain pass (A13.52).
    r.contribute({ id: 'asl.cav.noPinOnExact', query: 'mc.pinsOnExact', ref: 'ASLRB A13.52', apply: (v, { unit }, env) => v && !isCavalry(env, unit) });

    // A13.51: Cavalry that breaks Bails Out; its Horse bolts unless another Rider stays mounted.
    // Within an IFT attack the Bail Out waits for the attack's other MC (`heldBreaks`); outside one it is immediate.
    r.procedure<UnitFn>(MP.breakUnit, (next) => (ctx, unit) => {
      const horse = horseOf(ctx, unit);
      const was = ctx.state.pieces[unit];
      next!(ctx, unit);
      if (!horse || !was || isBroken(was) || !isBroken(pieceOf(ctx, unit))) return;
      const held = heldBreaks.get(ctx);
      if (held) held.push({ unit, horse });
      else brokeOffHorse(ctx, horse, [unit]);
    });

    // A13.511: the Horses on the ★ Vehicle line, after the attack on their Riders; then the A13.51 Bail Outs of the Riders
    // it broke, all MC of the attack made.
    r.procedure<ApplyResultFn>(FP.applyResult, (next) => (ctx, attack, column, finalDr, out) => {
      const horses = horsesHit(ctx, attack).map((h) => h.id);
      const outer = heldBreaks.get(ctx);
      const held: { unit: PieceId; horse: PieceId }[] = [];
      heldBreaks.set(ctx, held);
      try {
        next!(ctx, attack, column, finalDr, out);
        if (horses.length) horseLine(ctx, attack, column, finalDr, horses);
      } finally {
        if (outer) heldBreaks.set(ctx, outer);
        else heldBreaks.delete(ctx);
      }
      const byHorse = new Map<PieceId, PieceId[]>();
      for (const b of held) byHorse.set(b.horse, [...(byHorse.get(b.horse) ?? []), b.unit]);
      for (const [h, units] of [...byHorse].sort((a, b) => (a[0] < b[0] ? -1 : 1))) brokeOffHorse(ctx, h, units);
    });
  },
};

/** A13.511: the attack's DR on the ★ Vehicle line against the Horses in its Location. */
function horseLine(ctx: Ctx, attack: FireAttackCtx, column: number, finalDr: number, horses: PieceId[]) {
  // The same DR without the Cavalry -2 (never in `finalDr`) nor FFMO/FFNAM.
  const dr = finalDr + Number(ffnamApplies(attack)) + Number(ffmoApplies(ctx, attack));
  const kill = vehicleLineKill(column);
  const riders = new Map(horses.map((h) => [h, ridersOf(ctx, h)]));
  // Each Rider's counter and status before the attack (A13.511 "unaffected by that attack").
  const before = new Map([...riders.values()].flat().map((u) => [u, { defId: pieceOf(ctx, u).defId, broken: isBroken(pieceOf(ctx, u)) }]));
  let eliminated: PieceId[] = [];
  let reduced: PieceId | null = null;
  if (dr < kill) {
    const most = maxKia(ctx, column);
    eliminated = horses.length > most ? ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, horses, most, 'the Horses the DR affects (ASLRB A13.511, A7.308)') : horses;
  } else if (dr === kill) {
    reduced = horses.length > 1 ? (ctx.proc<RandomSelectFn>(MP.randomSelect)(ctx, horses, 1, 'the Horse Casualty Reduced (ASLRB A13.511)')[0] ?? null) : horses[0]!;
  }
  const alive = (id: PieceId) => ctx.state.pieces[id]?.loc.kind === 'hex';
  ctx.emit(HORSE_LINE_EVENT, { loc: attack.target, horses, column, kill, dr, eliminated: eliminated.filter(alive), reduced } satisfies HorseLineEvent);
  if (reduced && alive(reduced)) {
    const d = horseDef(ctx, reduced)!;
    if (d.size === 3) {
      ctx.emit('piece.replaced', { id: reduced, defId: reducedHorse(pieceOf(ctx, reduced).defId), from: pieceOf(ctx, reduced).defId, reason: 'cr' });
      splitReducedHorse(ctx, reduced, riders.get(reduced) ?? [], before);
    } else eliminated = [reduced];
  }
  for (const h of [...eliminated].sort()) if (alive(h)) loseHorse(ctx, h, riders.get(h) ?? [], 'eliminated on the ★ Vehicle line (ASLRB A13.511)', 'its Horse was eliminated (ASLRB A13.511)');
}
