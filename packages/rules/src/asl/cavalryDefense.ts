import type { Action, Ctx, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { hexOfLoc, locOf, type LocId } from '../common/location';
import { byId, otherSide, statics } from '../common/pieces';
import type { AmmoKind } from '../common/statics';
import { MOVE_BEFORE_FIRST_FIRE, moveInternals, movingInfo, type MoveHoldFn } from '../sk1/movement';
import { firstFireTargets, moveLoc, moveState } from '../sk1/moveState';
import { gun, isBroken, isPinned, pieceOf, setTags, T } from '../sk1/status';
import { pieceCovers, pieceNearestSpine } from '../sk2/arc';
import { ammoKinds, ammoStatus, defaultAmmo } from '../sk2/ammo';
import type { OrdnanceShot } from '../sk2/ordnance';
import { coveredArc } from '../sk2/status';
import { isCavalry } from './cavalry';
import { NO_FIRE, gunFireMarked, isMannedGun, shotWithNmc } from './ovrReaction';

/*
 * The DEFENDER against Cavalry in his own Location (ASLRB A13.351):
 * - "DEFENDER Infantry using TPBF vs Cavalry are also considered to be using FPF (and thus Area Fire)": a Defensive First
 *   Fire attack (mandatory TPBF included, A8.312) from inside the Location of a moving stack that holds Cavalry is FPF
 *   (`move.fireAsFinal`): every firer takes the A8.31 NMC on its Original DR (`fire.fpfUser`), and its FP is halved as Area
 *   Fire (A7.23; cumulative with the halving of a firer already marked, A8.31). The A13.6 EX: the 4-6-7's mandatory FPF at the
 *   Charging HS is "six FP (Area Fire and TPBF)" (four, tripled, halved).
 * - "Infantry manning a Gun must use OVR Prevention (C5.64) if possible, as if the Cavalry in their hex were a vehicle
 *   conducting an OVR": when a stack with Cavalry enters the Location of a manned enemy Gun, before any other Defensive First
 *   Fire there, each such Gun able to (C5.64: not "No IF", not malfunctioned or No Fire, a crew not broken, nor pinned for
 *   an Intensive shot; its CA turned to cover the hexside entered) fires once at the Location as an Infantry Target Type shot
 *   (Cavalry is attacked on the IFT: A13.5's -2 applies, `asl/cavalryFire.ts`), its Original To Hit DR a NMC for the crew
 *   (`shotWithNmc`); a fire-marked Gun's shot is Intensive Fire and leaves it No Fire, an unmarked one's a plain shot
 *   (C5.641). "Must": the DEFENDER chooses only the ammunition; there is no Pass.
 */

export const CAV_PREVENTION = 'asl.cav.ovrPrevention';
export const CAV_PREVENTION_EXT = 'asl.cav.preventionDone';
export type CavPreventAction = Action & { type: 'cav.prevent'; gun: PieceId; ammo?: AmmoKind };

/** The moving stack, when it holds Cavalry. */
const cavalryStack = (env: QueryEnv) => {
  const ms = moveState(env);
  return ms && !ms.vehicle && ms.hex && ms.units.some((u) => isCavalry(env, u)) ? ms : null;
};

/** Whether `decl`'s firers stand in the moving Cavalry's Location (their attack is TPBF vs Cavalry). */
function tpbfVsCavalry(env: QueryEnv, target: LocId, firers: PieceId[]): boolean {
  const ms = cavalryStack(env);
  if (!ms || moveLoc(ms) !== target || env.state.phase !== 'MPh') return false;
  const defender = otherSide(env.state, env.state.attacker);
  return firers.length > 0 && firers.every((u) => {
    const p = env.state.pieces[u];
    if (p?.side !== defender) return false;
    const holder = p?.loc.kind === 'held' ? env.state.pieces[p.loc.by] : p;
    return !!holder && holder.loc.kind === 'hex' && locOf(env.state, holder) === target;
  });
}

/** This entry's key: the stack's trail length (one window per Location entered). */
const entryKey = (env: QueryEnv) => {
  const ms = moveState(env);
  return ms ? `${ms.units.slice().sort().join(',')}@${ms.trail?.length ?? 0}` : '';
};

interface CavGun {
  gun: PieceId;
  crew: PieceId;
  intensive: boolean;
  ca?: number;
}

/** The DEFENDER's manned Guns in the Cavalry's Location able to make the C5.64 shot now. */
export function cavalryPreventionGuns(env: QueryEnv): CavGun[] {
  const ms = cavalryStack(env);
  const loc = ms && moveLoc(ms);
  if (!ms || !loc) return [];
  const side = otherSide(env.state, env.state.attacker);
  const map = statics(env).map;
  const out: CavGun[] = [];
  for (const g of Object.values(env.state.pieces).filter((p) => p.side === side && isMannedGun(env, p)).sort(byId)) {
    const crew = env.state.pieces[(g.loc as { by: PieceId }).by];
    if (!crew || crew.loc.kind !== 'hex' || locOf(env.state, crew) !== loc) continue;
    const def = gun(env, g)!;
    const intensive = gunFireMarked(g);
    if (g.tags[NO_FIRE] === true || def.noIntensive || g.tags[T.malf] === true || isBroken(crew) || (intensive && isPinned(crew))) continue;
    const hex = hexOfLoc(loc);
    const from = ms.from && ms.from !== hex ? ms.from : null;
    const at = map.hex(hex)?.cube;
    const aim = from ? map.hex(from)?.cube : null;
    let ca: number | undefined;
    if (at && aim && from && !pieceCovers(env, g.id, at, coveredArc(g), aim, from)) {
      const s = pieceNearestSpine(env, g.id, at, coveredArc(g), aim, from);
      if (s === null) continue;
      ca = s;
    }
    out.push({ gun: g.id, crew: crew.id, intensive, ...(ca !== undefined ? { ca } : {}) });
  }
  return out;
}

function shotsOf(env: QueryEnv, g: CavGun, loc: LocId): OrdnanceShot[] {
  const p = pieceOf(env, g.gun);
  const def = gun(env, p)!;
  const dflt = defaultAmmo(env, p, def);
  const kinds = ammoKinds(def).filter((k) => k !== 'CANISTER' && ammoStatus(env, p, def, k).available);
  return (kinds.length ? kinds : [dflt]).map((ammo) => ({ weapon: g.gun, target: loc, targetType: 'ITT' as const, ...(g.ca !== undefined ? { ca: g.ca } : {}), ...(g.intensive ? { intensive: true } : {}), ...(ammo !== dflt ? { ammo } : {}) }));
}

const doneOf = (env: QueryEnv): string[] => (env.state.ext[CAV_PREVENTION_EXT] as string[] | undefined) ?? [];

function openPrevention(ctx: Ctx): boolean {
  const ms = cavalryStack(ctx);
  if (!ms) return false;
  const key = entryKey(ctx);
  const done = doneOf(ctx);
  if (done.includes(key) || !cavalryPreventionGuns(ctx).length) return false;
  ctx.emit(CAV_PREVENTION_EXT, { done: [...done, key] });
  const top = ctx.state.decisions[ctx.state.decisions.length - 1];
  if (top?.kind === 'phase') ctx.popDecision(top.id);
  ctx.pushDecision({ kind: CAV_PREVENTION, owner: otherSide(ctx.state, ctx.state.attacker), deadlineClass: 'interrupt', data: { hex: moveLoc(ms), fired: [] } });
  return true;
}

export const aslCavalryDefenseModule: RuleModule = {
  id: 'asl.cavalryDefense',
  ref: 'ASLRB A13.351, C5.64, C5.641',
  summary: 'TPBF vs Cavalry is FPF (Area Fire, the NMC); a Gun crew uses OVR Prevention against Cavalry entering its Location.',
  requires: ['asl.cavalry', 'asl.tpbf', 'asl.ovrReaction'],
  install(r) {
    r.event<{ done: string[] }>({
      type: CAV_PREVENTION_EXT,
      apply(s, e) {
        if (e.done.length) s.ext[CAV_PREVENTION_EXT] = e.done;
        else delete s.ext[CAV_PREVENTION_EXT];
      },
    });
    r.contribute({ id: 'asl.cav.tpbfFpf', query: 'move.fireAsFinal', ref: 'ASLRB A13.351', apply: (v, { decl }, env) => v || tpbfVsCavalry(env, decl.target, [...decl.units, ...decl.sw]) });
    r.contribute({
      id: 'asl.cav.fpfUser',
      query: 'fire.fpfUser',
      ref: 'ASLRB A13.351, A8.31',
      apply: (v, { unit, attack }, env) => v || (attack.mode === 'fpf' && tpbfVsCavalry(env, attack.target, [unit])),
    });
    r.contribute({
      id: 'asl.cav.fpfArea',
      query: 'fire.partFp',
      layer: 200,
      ref: 'ASLRB A13.351',
      label: '½ FPF vs Cavalry (Area Fire, ASLRB A13.351)',
      when: ({ part, attack }, env) => attack.mode === 'fpf' && tpbfVsCavalry(env, attack.target, [part.firer]),
      apply: (v) => v / 2,
    });

    // OVR Prevention against Cavalry: before any other Defensive First Fire at the entry (mandatory TPBF included).
    r.procedure<MoveHoldFn>(MOVE_BEFORE_FIRST_FIRE, (next) => (ctx) => openPrevention(ctx) || !!next?.(ctx));
    r.action<CavPreventAction>({
      type: 'cav.prevent',
      decisionKinds: [CAV_PREVENTION],
      legal(env, d) {
        const fired = (d.data as { fired: PieceId[] }).fired;
        const loc = (d.data as { hex: LocId }).hex;
        return cavalryPreventionGuns(env)
          .filter((g) => !fired.includes(g.gun))
          .flatMap((g) => shotsOf(env, g, loc).map((s) => ({ type: 'cav.prevent' as const, gun: g.gun, ...(s.ammo !== undefined ? { ammo: s.ammo } : {}) })));
      },
      validate(env, a, d) {
        if ((d.data as { fired: PieceId[] }).fired.includes(a.gun)) return `${a.gun} has made its OVR Prevention shot (ASLRB C5.64)`;
        const g = cavalryPreventionGuns(env).find((x) => x.gun === a.gun);
        if (!g) return `${a.gun} may make no OVR Prevention shot at the Cavalry (ASLRB A13.351, C5.64)`;
        if (pieceOf(env, a.gun).side !== (a.side as SideId)) return `${a.gun} is not yours`;
        return null;
      },
      resolve(ctx, a, d) {
        const loc = (d.data as { hex: LocId }).hex;
        const g = cavalryPreventionGuns(ctx).find((x) => x.gun === a.gun)!;
        const shots = shotsOf(ctx, g, loc);
        const shot = shots.find((s) => s.ammo === a.ammo) ?? shots[0]!;
        const ms = moveState(ctx)!;
        shotWithNmc(ctx, shot, g.intensive ? 'subsequentFirst' : 'first', `OVR Prevention To Hit ${g.gun} vs Cavalry`, { moving: firstFireTargets(ctx, ms), movingInfo: movingInfo(ctx, ms) }, 'A13.351, C5.64');
        if (g.intensive && ctx.state.pieces[g.gun]) setTags(ctx, g.gun, { [NO_FIRE]: true });
        ctx.popDecision(d.id);
        const fired = [...(d.data as { fired: PieceId[] }).fired, g.gun].sort();
        if (ctx.state.result) return;
        if (moveState(ctx) && cavalryPreventionGuns(ctx).some((x) => !fired.includes(x.gun))) {
          ctx.pushDecision({ kind: CAV_PREVENTION, owner: d.owner, deadlineClass: 'interrupt', data: { hex: loc, fired } });
          return;
        }
        if (!moveState(ctx)) {
          moveInternals.reAskMover(ctx);
          return;
        }
        if (ctx.proc<MoveHoldFn>(MOVE_BEFORE_FIRST_FIRE)(ctx)) return;
        moveInternals.offerFirstFire(ctx);
      },
    });
    r.autoResolver({
      id: 'asl.cav.prevention-timeout',
      decisionKind: CAV_PREVENTION,
      resolve: (env, d, reason) => {
        if (reason !== 'timeout') return null;
        const fired = (d.data as { fired: PieceId[] }).fired;
        const g = cavalryPreventionGuns(env).find((x) => !fired.includes(x.gun));
        return g ? { type: 'cav.prevent', gun: g.gun } : null;
      },
    });
    r.on<{ phase: string }>({
      id: 'asl.cav.prevention.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, e) {
        if (e.payload.phase === 'MPh' && doneOf(ctx).length) ctx.emit(CAV_PREVENTION_EXT, { done: [] });
      },
    });
  },
};
