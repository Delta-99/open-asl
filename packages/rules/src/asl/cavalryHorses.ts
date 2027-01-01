import { Layer, type Action, type Ctx, type Piece, type PieceId, type QueryEnv, type RuleModule } from '@asl/engine';
import { PHASE_DECISION } from '../common/turn';
import { byId, defOf } from '../common/pieces';
import { hexOfLoc, isGroundLoc, locOf, type LocId } from '../common/location';
import { knownEnemyOccupantsAt } from '../sk1/known';
import { moveState } from '../sk1/moveState';
import { MOVE_FINISH, moveInternals, type MoveFinishFn, type MoveState } from '../sk1/movement';
import { recoverDrm } from '../sk1/rally';
import { T, isBroken, isGoodOrder, isPinned, mmc, pieceOf, setTags, smc } from '../sk1/status';
import { terrainOf } from '../sk1/terrain';
import { CAV_GALLOP, CAV_HORSE, CAV_MOUNT_HORSE, HORSE_MOVED, horseDef, horseOf, horsesAt, isCavalry, isHorse, ridersOf } from './cavalry';
import { isArmedPersonnel } from './prisoners';
import { wireKnownTo } from './wire';

/*
 * Horses apart from their Riders (ASLRB A13.32, A13.7, D.2):
 * - A13.7 leading: during its MPh an unbroken Infantry/Cavalry unit leads unmounted Horse counters of its side up to
 *   triple its own size (a SMC 1, a HS or crew 2, a squad 4; a SMC Horse 1, a HS Horse 2, a squad Horse 4: a SMC leads
 *   three SMC Horses, a HS a squad Horse plus a HS Horse). `cav.lead` takes them along (no MF); they go where the stack
 *   goes, at no MF cost, but not into terrain Cavalry may not enter [EXC: Bypass], nor by Assault Movement. Units that
 *   break drop out of the count: the horses beyond what the rest may lead stay where they are. A led Horse may be
 *   eliminated as a SW is (`cav.killHorse`). The lead ends with the stack's move.
 * - A13.32 splitting: a single unit mounting a Horse too large for it first splits it: a HS or crew turns a squad Horse
 *   into two HS Horses and rides one; a SMC creates a SMC Horse and rides that [EXC: none if the Horse already carries its
 *   capacity of MMC]. A Cavalry SMC may create a SMC Horse from its MMC Horse during its MPh (`cav.smcHorse`). A squad
 *   Horse is split into two HS Horses when the squad Riding it Deploys (here: whenever a squad Horse carries two MMC).
 * - A13.32 recombining: a HS Horse carrying a squad (its HS Riders Recombined, A1.32) takes the other HS Horse of the
 *   Location back into a squad Horse; two unmounted HS Horses with a unit of their side in their Location may Recombine
 *   in that side's RPh or MPh (`cav.recombineHorses`).
 * - A13.7 capture: an unmounted Horse is captured as a SW is Recovered (A4.44), by an unpinned Good Order Infantry unit in
 *   its Location with no armed Known enemy unit there: as the unit's sole RPh action, or in its MPh for one MF (once per
 *   unit per Horse per MPh), on a Final dr < 6 (Recovery drm apply). Its own side never needs to Recover it (A13.7).
 *   Cavalry does not Recover (A13.33).
 * - D.2 straddle: Cavalry (and the horses it leads) that ends its MPh in Bypass stays in Bypass (A4.32's "may not end in
 *   Bypass" is Infantry's): the lasting `cavBypass` tag keeps the hexsides it went along. Fire at it traces to their
 *   corners, without the obstacle's TEM (A4.34, `asl/bypass.ts`'s `bypass.stationary`), and its next move starts there.
 *   Cavalry has no VCA: the hexsides it went along stand for "the hexside facing their CAFP".
 */

export const CAV_LEAD = 'asl.cav.lead';
export const CAV_BYPASS = 'cavBypass';
export const CAV_CAPTURE_TRIED = 'cavCaptureTried';
export const CAV_HORSE_SPLIT_EVENT = 'asl.cav.horseSplit';
export const CAV_CAPTURE_EVENT = 'asl.cav.capture';

export interface CavLead {
  horses: PieceId[];
}
interface StraddlePos {
  hex: string;
  sides: number[];
  at: number;
  base: number;
}

export type CavHorseAction =
  | (Action & { type: 'cav.lead'; horses: PieceId[] })
  | (Action & { type: 'cav.killHorse'; horse: PieceId })
  | (Action & { type: 'cav.smcHorse'; unit: PieceId })
  | (Action & { type: 'cav.recombineHorses'; horses: [PieceId, PieceId] })
  | (Action & { type: 'cav.capture'; unit: PieceId; horse: PieceId });

/** A Horse counter's size in SMC-horses: one, two (HS), four (squad) (A13.7). */
export const horseSize = (env: QueryEnv, horse: PieceId): number => {
  const s = horseDef(env, horse)?.size ?? 0;
  return s === 3 ? 4 : s;
};
/** A unit's size for leading: SMC 1, HS or crew 2, squad 4 (A13.7). */
const unitSize = (env: QueryEnv, p: Piece): number => {
  if (smc(env, p)) return 1;
  const d = defOf(env, p);
  return d.kind === 'squad' ? 4 : d.kind === 'hs' || d.kind === 'crew' ? 2 : 0;
};

const leadRecord = (env: QueryEnv): CavLead | null => (env.state.ext[CAV_LEAD] as CavLead | undefined) ?? null;
/** The unmounted Horses the moving stack leads (A13.7). */
export const ledHorses = (env: QueryEnv): PieceId[] => (moveState(env) ? (leadRecord(env)?.horses ?? []) : []);

/** How many SMC-horses the unbroken units of the moving stack may lead (A13.7: triple their size). */
function leadCapacity(env: QueryEnv, ms: MoveState): number {
  return 3 * ms.units.map((u) => pieceOf(env, u)).filter((p) => !isBroken(p) && p.loc.kind === 'hex').reduce((n, p) => n + unitSize(env, p), 0);
}

/** A Horse with no Rider. */
const unmounted = (env: QueryEnv, horse: PieceId) => ridersOf(env, horse).length === 0;

/** Terrain Cavalry/horses may not enter (A13.3 Cavalry column: buildings and rubble; Wire, B26.42). */
export function cavalryNaHex(env: QueryEnv, hex: string): boolean {
  const t = terrainOf(env, hex);
  return !!t.building || t.id.startsWith('building') || t.id.startsWith('rubble') || !!wireKnownTo(env, hex, env.state.attacker);
}

/** Why the moving stack may not lead `horses` (A13.7), or null. */
export function leadIllegal(env: QueryEnv, horses: PieceId[]): string | null {
  if (env.state.phase !== 'MPh') return 'Horses are led in the MPh (ASLRB A13.7)';
  const ms = moveState(env);
  if (!ms || ms.vehicle || !ms.hex || !ms.units.length) return 'Lead horses as part of a stack\'s move';
  if (ms.assault) return 'No horse moves by Assault Movement (ASLRB A13.7)';
  const loc = locOf(env.state, pieceOf(env, ms.units[0]!));
  if (!loc || !isGroundLoc(loc)) return 'Horses stay at ground level (ASLRB A13.3)';
  const led = ledHorses(env);
  if (!horses.length) return 'Name the Horse counters to lead';
  for (const h of horses) {
    const p = env.state.pieces[h];
    if (!p || !isHorse(env, h)) return 'Not a Horse counter';
    if (p.side !== env.state.attacker) return 'Not your Horse: capture it first (ASLRB A13.7)';
    if (p.loc.kind !== 'hex' || locOf(env.state, p) !== loc) return 'The Horse is not in the stack\'s Location';
    if (!unmounted(env, h)) return 'A mounted Horse goes with its Riders';
    if (led.includes(h)) return 'Already led';
  }
  const need = [...led, ...horses].reduce((n, h) => n + horseSize(env, h), 0);
  const cap = leadCapacity(env, ms);
  if (need > cap) return `The stack's unbroken units lead Horse counters up to triple their size: ${cap} SMC-horses, not ${need} (ASLRB A13.7)`;
  return null;
}

/** Why `side`'s `unit` may not try to capture enemy Horse `horse` now (A13.7, A4.44, A13.33), or null. */
export function horseCaptureIllegal(env: QueryEnv, unit: PieceId, horse: PieceId): string | null {
  const u = env.state.pieces[unit];
  const h = env.state.pieces[horse];
  if (!u || !h || !isHorse(env, horse)) return 'Not a Horse counter';
  const rph = env.state.phase === 'RPh';
  const side = rph ? ((env.state.decisions[env.state.decisions.length - 1]?.data?.['side'] as string | undefined) ?? env.state.attacker) : env.state.attacker;
  if (u.side !== side) return 'Not your unit';
  if (h.side === u.side) return 'Your side\'s Horse needs no Recovery (ASLRB A13.7)';
  if (!rph && env.state.phase !== 'MPh') return 'A Horse is captured in the RPh or the MPh (ASLRB A4.44)';
  if (isCavalry(env, unit)) return 'Cavalry does not Recover (ASLRB A13.33)';
  if (!mmc(env, u) && !smc(env, u)) return 'Only Infantry captures a Horse (ASLRB A4.44)';
  if (!isGoodOrder(env, u) || isPinned(u)) return 'Recovery needs an unpinned Good Order unit (ASLRB A4.44)';
  if (!unmounted(env, horse)) return 'A mounted Horse is not captured';
  const loc = locOf(env.state, u);
  if (!loc || h.loc.kind !== 'hex' || locOf(env.state, h) !== loc) return 'The Horse is not in the unit\'s Location';
  if (knownEnemyOccupantsAt(env, loc, u.side).some((p) => isArmedPersonnel(env, p))) return 'No Recovery in a Location with an armed, Known enemy unit (ASLRB A4.44)';
  if (String(h.tags[CAV_CAPTURE_TRIED] ?? '').split(',').includes(unit)) return 'One attempt per unit per Horse per phase (ASLRB A4.44)';
  if (rph) {
    if (u.tags[T.rphAction]) return 'Unit already acted this RPh: Recovery is its sole action (ASLRB A4.44)';
    return env.query('rally.actionIllegal', { unit, action: 'recover' }, null);
  }
  const ms = moveState(env);
  if (!ms || ms.vehicle || !ms.units.includes(unit)) return 'Capture as part of the unit\'s move (one MF)';
  if (ms.bypass) return 'No Recovery by a unit in Bypass (ASLRB A4.44)';
  if (moveInternals.remaining(ms, unit) < 1) return 'Capturing costs one MF (ASLRB A4.44)';
  return null;
}

/** Why `unit` may not create a SMC Horse from its MMC Horse now (A13.32), or null. */
export function smcHorseIllegal(env: QueryEnv, unit: PieceId): string | null {
  if (env.state.phase !== 'MPh') return 'A SMC Horse is created in the MPh (ASLRB A13.32)';
  const p = env.state.pieces[unit];
  if (!p || p.side !== env.state.attacker || !smc(env, p)) return 'Only a Cavalry SMC creates a SMC Horse (ASLRB A13.32)';
  const horse = horseOf(env, unit);
  if (!horse) return 'Not mounted';
  if ((horseDef(env, horse)?.size ?? 1) < 2) return 'Already on a SMC Horse';
  const ms = moveState(env);
  if (ms && !ms.units.includes(unit)) return 'Not while another stack moves';
  if (!ms && p.tags[T.moved]) return 'This unit has moved';
  return null;
}

/** Why `horses` may not Recombine into a squad Horse now (A13.32), or null. */
export function recombineHorsesIllegal(env: QueryEnv, side: string, horses: PieceId[]): string | null {
  if (env.state.phase !== 'RPh' && env.state.phase !== 'MPh') return 'Horses Recombine in the RPh or MPh (ASLRB A13.32)';
  if (env.state.phase === 'MPh' && (env.state.attacker !== side || moveState(env))) return 'Only between moves of your MPh';
  if (horses.length !== 2 || horses[0] === horses[1]) return 'Two HS Horse counters Recombine';
  const ps = horses.map((h) => env.state.pieces[h]);
  if (ps.some((p) => !p || !isHorse(env, p.id) || p.side !== side)) return 'Two of your HS Horse counters';
  if (ps.some((p) => horseDef(env, p!.id)!.size !== 2)) return 'Only two HS Horse counters Recombine (ASLRB A13.32)';
  if (ps.some((p) => !unmounted(env, p!.id))) return 'Unmounted Horses Recombine (ASLRB A13.32); mounted ones with their Riders (A1.32)';
  const loc = locOf(env.state, ps[0]!);
  if (!loc || ps[1]!.loc.kind !== 'hex' || locOf(env.state, ps[1]!) !== loc) return 'Both in one Location';
  const with_ = Object.values(env.state.pieces).some((p) => p.side === side && p.loc.kind === 'hex' && locOf(env.state, p) === loc && !isBroken(p) && (mmc(env, p) || smc(env, p)));
  if (!with_) return 'Only when "accompanied" by an unbroken unit of their side (ASLRB A13.32, A13.7)';
  return null;
}

/** A piece id not yet in use, from `base`. */
function freshId(env: QueryEnv, base: string): PieceId {
  if (!env.state.pieces[base]) return base;
  for (let i = 2; ; i++) if (!env.state.pieces[`${base}${i}`]) return `${base}${i}`;
}

/** The reason of a led Horse the moving stack eliminates like a SW (A13.7): the log gives it a line of its own. */
export const HORSE_KILLED_REASON = 'eliminated by the unit leading it (ASLRB A13.7)';

/** Make a new Horse counter of `defId` beside `from`, its MPh record and Gallop copied (A13.32). */
function newHorse(ctx: Ctx, from: PieceId, defId: string, suffix: string): PieceId {
  const h = pieceOf(ctx, from);
  const id = freshId(ctx, `${from}.${suffix}`);
  const keep = [HORSE_MOVED, CAV_GALLOP, T.cx, CAV_BYPASS];
  const tags = Object.fromEntries(keep.filter((k) => h.tags[k] !== undefined).map((k) => [k, h.tags[k]]));
  ctx.emit('piece.created', { piece: { id, defId, side: h.side, loc: { ...h.loc }, tags } });
  return id;
}

/**
 * The Horse a single unit mounting `horse` rides (A13.32): a HS or crew on a squad Horse splits it into two HS Horses;
 * a SMC on a larger Horse creates a SMC Horse, unless the Horse already carries its capacity of MMC.
 */
export function horseForMount(ctx: Ctx, units: PieceId[], horse: PieceId): PieceId {
  if (units.length !== 1) return horse;
  const p = pieceOf(ctx, units[0]!);
  const size = horseDef(ctx, horse)?.size ?? 1;
  const mmcRiders = ridersOf(ctx, horse).map((u) => pieceOf(ctx, u)).filter((x) => !smc(ctx, x));
  const d = defOf(ctx, p);
  if ((d.kind === 'hs' || d.kind === 'crew') && size === 3 && !mmcRiders.length) {
    const from = pieceOf(ctx, horse).defId;
    ctx.emit('piece.replaced', { id: horse, defId: 'x.horse2', from, reason: 'deploy' });
    const other = newHorse(ctx, horse, 'x.horse2', 'h');
    ctx.emit(CAV_HORSE_SPLIT_EVENT, { horse, from, into: [horse, other], why: 'a HS mounting a squad Horse', kind: 'hsMount' });
    return horse;
  }
  if (smc(ctx, p) && size >= 2) {
    const full = size === 3 ? mmcRiders.some((x) => defOf(ctx, x).kind === 'squad') || mmcRiders.length >= 2 : mmcRiders.length >= 1;
    if (full) return horse;
    const mine = newHorse(ctx, horse, 'x.horse1', 's');
    ctx.emit(CAV_HORSE_SPLIT_EVENT, { horse, from: pieceOf(ctx, horse).defId, into: [horse, mine], why: 'a SMC Horse created', kind: 'smc' });
    return mine;
  }
  return horse;
}

/** The units in `loc` left straddling a hexside in Bypass (D.2), with the hexsides each went along. */
function straddling(env: QueryEnv, loc: LocId): [PieceId, number[]][] {
  const out: [PieceId, number[]][] = [];
  const hex = hexOfLoc(loc);
  // Only a unit in the hex may straddle one of its hexsides: the rest need not be sorted.
  for (const p of Object.values(env.state.pieces).filter((q) => q.loc.kind === 'hex' && q.loc.hex === hex).sort(byId)) {
    const pos = straddleOf(p);
    if (pos && locOf(env.state, p) === loc && pos.hex === hex) out.push([p.id, pos.sides]);
  }
  return out;
}
const straddleOf = (p: Piece | undefined): StraddlePos | null => {
  const v = p?.tags[CAV_BYPASS];
  if (typeof v !== 'string') return null;
  try {
    return JSON.parse(v) as StraddlePos;
  } catch {
    return null;
  }
};

/** Every unit of the stack is Cavalry (D.2: Cavalry may end its MPh in Bypass). */
const allMounted = (env: QueryEnv, ms: MoveState) => ms.units.length > 0 && ms.units.every((u) => isCavalry(env, u));

function capture(ctx: Ctx, unit: PieceId, horse: PieceId, rph: boolean) {
  const dr = ctx.roll(`Capture ${horse}`, 1).total + recoverDrm(ctx, unit);
  const h = pieceOf(ctx, horse);
  setTags(ctx, horse, { [CAV_CAPTURE_TRIED]: [...String(h.tags[CAV_CAPTURE_TRIED] ?? '').split(',').filter(Boolean), unit].sort().join(',') });
  const side = pieceOf(ctx, unit).side;
  const ok = dr < 6;
  if (ok) ctx.emit('sk1.sw.owner', { id: horse, side, from: h.side });
  ctx.emit(CAV_CAPTURE_EVENT, { unit, horse, dr, captured: ok, phase: rph ? 'RPh' : 'MPh' });
}

export const aslCavalryHorsesModule: RuleModule = {
  id: 'asl.cavalryHorses',
  ref: 'ASLRB A13.32, A13.7, D.2',
  summary: 'Horses apart from their Riders: leading, splitting and Recombining Horse counters, capture by Recovery, Cavalry left in Bypass.',
  requires: ['asl.cavalry', 'asl.bypass'],
  install(r) {
    r.event<{ record: CavLead | null }>({
      type: CAV_LEAD,
      apply(d, { record }) {
        if (record && record.horses.length) d.ext[CAV_LEAD] = record;
        else delete d.ext[CAV_LEAD];
      },
    });
    r.event({ type: CAV_HORSE_SPLIT_EVENT, apply() {} });
    r.event({ type: CAV_CAPTURE_EVENT, apply() {} });
    r.procedure<(c: Ctx, units: PieceId[], horse: PieceId) => PieceId>(CAV_MOUNT_HORSE, () => (ctx, units, horse) => horseForMount(ctx, units, horse));

    // ---------------------------------------------------------------- A13.7 leading
    // Led horses go where the stack goes; those beyond what its unbroken units may lead stay behind.
    r.on<{ id: PieceId; loc: Piece['loc'] }>({
      id: 'asl.cav.lead.follow',
      event: 'piece.moved',
      handler(ctx, ev) {
        const rec = leadRecord(ctx);
        const ms = moveState(ctx);
        if (!rec || !ms || !ms.units.includes(ev.payload.id) || ev.payload.loc.kind !== 'hex') return;
        let room = leadCapacity(ctx, ms);
        const keep: PieceId[] = [];
        for (const h of rec.horses) {
          const p = ctx.state.pieces[h];
          if (!p || p.loc.kind !== 'hex' || !unmounted(ctx, h)) continue;
          if (horseSize(ctx, h) > room) continue;
          room -= horseSize(ctx, h);
          keep.push(h);
        }
        if (keep.length !== rec.horses.length) ctx.emit(CAV_LEAD, { record: { horses: keep } });
        const to = ev.payload.loc;
        const used = Math.max(0, ...ms.units.map((u) => ms.spent[u] ?? 0));
        for (const h of keep) {
          const p = pieceOf(ctx, h);
          if (p.loc.kind === 'hex' && p.loc.hex === to.hex && !p.loc.level) continue;
          ctx.emit('piece.moved', { id: h, loc: { kind: 'hex', hex: to.hex } });
          setTags(ctx, h, { [HORSE_MOVED]: Math.max(used, 1) });
        }
      },
    });
    // The lead ends with the stack's move.
    r.on<{ state: MoveState | null }>({
      id: 'asl.cav.lead.end',
      event: 'sk1.move.state',
      handler(ctx, ev) {
        if (!ev.payload.state && ctx.state.ext[CAV_LEAD]) ctx.emit(CAV_LEAD, { record: null });
      },
    });
    r.on<{ phase: string }>({
      id: 'asl.cav.horses.mphEnd',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ctx.state.ext[CAV_LEAD]) ctx.emit(CAV_LEAD, { record: null });
        if (ev.payload.phase !== 'MPh' && ev.payload.phase !== 'RPh') return;
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[CAV_CAPTURE_TRIED] !== undefined) setTags(ctx, p.id, { [CAV_CAPTURE_TRIED]: null });
      },
    });
    // No led horse (nor Cavalry) into terrain Cavalry may not enter, nor above ground level [EXC: Bypass] (A13.7, A13.3).
    r.contribute({
      id: 'asl.cav.lead.stepIllegal',
      query: 'move.stepIllegal',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.7, A13.3',
      apply: (v, { ms, to }, env) => {
        if (v || !ledHorses(env).length) return v;
        if (!isGroundLoc(to)) return 'Led horses stay at ground level (ASLRB A13.3, A13.7)';
        return cavalryNaHex(env, hexOfLoc(to)) ? 'Led horses may not enter terrain prohibited to Cavalry, except by Bypass (ASLRB A13.7)' : null;
      },
    });
    // Mounted Cavalry into a building/rubble hex (Cavalry column "NA"): the reason, not an MF shortfall (A13.3, D.2).
    r.contribute({
      id: 'asl.cav.naTerrain',
      query: 'move.stepIllegal',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.3, D.2',
      apply: (v, { ms, to }, env) => {
        if (v || ms.vehicle || !ms.units.some((u) => isCavalry(env, u)) || hexOfLoc(to) === ms.hex) return v;
        const t = terrainOf(env, hexOfLoc(to));
        return !!t.building || t.id.startsWith('building') || t.id.startsWith('rubble') ? `Cavalry may not enter ${t.name ?? t.id} (Terrain Chart: NA); it passes a building only by Bypass (ASLRB A13.3, D.2)` : null;
      },
    });
    r.contribute({
      id: 'asl.cav.bypassObstacle',
      query: 'move.bypassIllegal',
      layer: Layer.Clamp,
      ref: 'ASLRB A13.3, A13.7, D.2',
      apply: (v, { ms, to, bypass }, env) => {
        if (v || bypass?.length || !ms.bypass || hexOfLoc(to) !== ms.bypass.hex) return v;
        if (!cavalryNaHex(env, ms.bypass.hex)) return null;
        if (ms.units.some((u) => isCavalry(env, u))) return 'Cavalry passes a building only by Bypass (ASLRB A13.3, D.2)';
        if (ledHorses(env).length) return 'Led horses pass a building only by Bypass (ASLRB A13.7)';
        return null;
      },
    });
    r.action<CavHorseAction & { type: 'cav.lead' }>({
      type: 'cav.lead',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        const ms = moveState(env);
        if (!ms || ms.vehicle || !ms.hex || env.state.phase !== 'MPh' || !ms.units.length) return [];
        const loc = locOf(env.state, pieceOf(env, ms.units[0]!));
        if (!loc) return [];
        const led = ledHorses(env);
        const free = horsesAt(env, loc).filter((h) => h.side === env.state.attacker && !led.includes(h.id) && unmounted(env, h.id)).map((h) => h.id);
        const out: CavHorseAction[] = [];
        for (const h of free) if (!leadIllegal(env, [h])) out.push({ type: 'cav.lead', horses: [h] } as CavHorseAction);
        if (free.length > 1 && !leadIllegal(env, free)) out.push({ type: 'cav.lead', horses: free } as CavHorseAction);
        return out;
      },
      validate: (env, a) => leadIllegal(env, a.horses),
      resolve(ctx, a) {
        ctx.emit(CAV_LEAD, { record: { horses: [...ledHorses(ctx), ...[...a.horses].sort()] } });
        moveInternals.reAskMover(ctx);
      },
    });
    r.action<CavHorseAction & { type: 'cav.killHorse' }>({
      type: 'cav.killHorse',
      decisionKinds: [PHASE_DECISION],
      legal: (env) => ledHorses(env).map((horse) => ({ type: 'cav.killHorse', horse }) as CavHorseAction),
      validate: (env, a) => (ledHorses(env).includes(a.horse) ? null : 'Only a Horse counter the moving stack leads is eliminated like a SW (ASLRB A13.7)'),
      resolve(ctx, a) {
        ctx.emit(CAV_LEAD, { record: { horses: ledHorses(ctx).filter((h) => h !== a.horse) } });
        ctx.emit('piece.eliminated', { id: a.horse, reason: HORSE_KILLED_REASON });
        moveInternals.reAskMover(ctx);
      },
    });

    // ---------------------------------------------------------------- A13.32 splitting and Recombining
    r.action<CavHorseAction & { type: 'cav.smcHorse' }>({
      type: 'cav.smcHorse',
      decisionKinds: [PHASE_DECISION],
      legal(env) {
        if (env.state.phase !== 'MPh') return [];
        const ms = moveState(env);
        const pool = ms ? ms.units : Object.values(env.state.pieces).filter((p) => p.side === env.state.attacker && p.loc.kind === 'hex').map((p) => p.id);
        return pool
          .filter((u) => !smcHorseIllegal(env, u))
          .sort()
          .map((unit) => ({ type: 'cav.smcHorse', unit }) as CavHorseAction);
      },
      validate: (env, a) => smcHorseIllegal(env, a.unit),
      resolve(ctx, a) {
        const from = horseOf(ctx, a.unit)!;
        const mine = newHorse(ctx, from, 'x.horse1', 's');
        setTags(ctx, a.unit, { [CAV_HORSE]: mine });
        ctx.emit(CAV_HORSE_SPLIT_EVENT, { horse: from, from: pieceOf(ctx, from).defId, into: [from, mine], why: 'a SMC Horse created', kind: 'smc' });
        if (moveState(ctx)) moveInternals.reAskMover(ctx);
      },
    });
    r.action<CavHorseAction & { type: 'cav.recombineHorses' }>({
      type: 'cav.recombineHorses',
      decisionKinds: [PHASE_DECISION],
      legal(env, d) {
        const side = (d.data?.['side'] as string | undefined) ?? env.state.attacker;
        const own = Object.values(env.state.pieces).filter((p) => p.side === side && isHorse(env, p.id) && horseDef(env, p.id)!.size === 2 && p.loc.kind === 'hex').sort(byId);
        const out: CavHorseAction[] = [];
        for (let i = 0; i < own.length; i++) for (let j = i + 1; j < own.length; j++) if (!recombineHorsesIllegal(env, side, [own[i]!.id, own[j]!.id])) out.push({ type: 'cav.recombineHorses', horses: [own[i]!.id, own[j]!.id] } as CavHorseAction);
        return out;
      },
      validate: (env, a) => recombineHorsesIllegal(env, a.side, a.horses),
      resolve(ctx, a) {
        const [keep, gone] = [...a.horses].sort() as [PieceId, PieceId];
        mergeHorses(ctx, keep, gone);
      },
    });
    // A squad Horse carrying two MMC (the squad Deployed, A1.31) splits; a HS Horse carrying a squad (its HS Recombined,
    // A1.32) takes back another HS Horse of the Location.
    r.afterAction({
      id: 'asl.cav.horseSize',
      priority: 55,
      run(ctx) {
        for (const h of Object.values(ctx.state.pieces).filter((p) => isHorse(ctx, p.id) && p.loc.kind === 'hex').sort(byId)) {
          const size = horseDef(ctx, h.id)!.size;
          const mmcs = ridersOf(ctx, h.id).filter((u) => !smc(ctx, pieceOf(ctx, u)));
          if (size === 3 && mmcs.length === 2) {
            ctx.emit('piece.replaced', { id: h.id, defId: 'x.horse2', from: h.defId, reason: 'deploy' });
            const other = newHorse(ctx, h.id, 'x.horse2', 'h');
            setTags(ctx, mmcs[1]!, { [CAV_HORSE]: other });
            ctx.emit(CAV_HORSE_SPLIT_EVENT, { horse: h.id, from: h.defId, into: [h.id, other], why: 'its squad Deployed (ASLRB A13.32)', kind: 'deploy' });
          } else if (size === 2 && mmcs.some((u) => defOf(ctx, pieceOf(ctx, u)).kind === 'squad')) {
            const loc = locOf(ctx.state, h);
            const spare = horsesAt(ctx, loc!).find((x) => x.id !== h.id && x.side === h.side && horseDef(ctx, x.id)!.size === 2 && !ridersOf(ctx, x.id).some((u) => !smc(ctx, pieceOf(ctx, u))));
            if (spare) mergeHorses(ctx, h.id, spare.id);
          }
        }
      },
    });

    // ---------------------------------------------------------------- A13.7 capture
    r.action<CavHorseAction & { type: 'cav.capture' }>({
      type: 'cav.capture',
      decisionKinds: [PHASE_DECISION],
      legal(env, d) {
        if (env.state.phase !== 'RPh' && env.state.phase !== 'MPh') return [];
        const side = env.state.phase === 'RPh' ? ((d.data?.['side'] as string | undefined) ?? env.state.attacker) : env.state.attacker;
        const ms = moveState(env);
        const units = env.state.phase === 'MPh' ? (ms?.units ?? []) : Object.values(env.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex').map((p) => p.id);
        const out: CavHorseAction[] = [];
        for (const u of [...units].sort()) {
          const loc = locOf(env.state, pieceOf(env, u));
          if (!loc) continue;
          for (const h of horsesAt(env, loc)) if (h.side !== side && !horseCaptureIllegal(env, u, h.id)) out.push({ type: 'cav.capture', unit: u, horse: h.id } as CavHorseAction);
        }
        return out;
      },
      validate: (env, a) => horseCaptureIllegal(env, a.unit, a.horse),
      resolve(ctx, a) {
        if (ctx.state.phase === 'RPh') {
          setTags(ctx, a.unit, { [T.rphAction]: true });
          capture(ctx, a.unit, a.horse, true);
          return;
        }
        capture(ctx, a.unit, a.horse, false);
        moveInternals.spendInPlace(ctx, moveState(ctx)!, 1, {});
        moveInternals.afterMfExpenditure(ctx);
      },
    });

    // ---------------------------------------------------------------- D.2 Cavalry left in Bypass
    r.contribute({ id: 'asl.cav.bypassEnd', query: 'bypass.mayEndIn', ref: 'ASLRB D.2', apply: (v, { ms }, env) => v || allMounted(env, ms) });
    r.contribute({ id: 'asl.cav.bypassStationary', query: 'bypass.stationary', ref: 'ASLRB D.2, A4.34', apply: (v, { target }, env) => [...v, ...straddling(env, target)] });
    // Its next move starts in that Bypass.
    r.contribute({
      id: 'asl.cav.bypassStart',
      query: 'move.startState',
      ref: 'ASLRB D.2',
      apply: (v, { units }, env) => {
        const pos = units.map((u) => straddleOf(env.state.pieces[u]));
        const p0 = pos[0];
        if (!p0 || pos.some((p) => !p || p.hex !== p0.hex || p.at !== p0.at)) return v;
        const here = env.state.pieces[units[0]!];
        if (!here || here.loc.kind !== 'hex' || here.loc.hex !== p0.hex) return v;
        return { ...v, bypass: { hex: p0.hex, sides: [...p0.sides], at: p0.at, base: p0.base } };
      },
    });
    r.procedure<MoveFinishFn>(MOVE_FINISH, (next) => (ctx) => {
      const ms = moveState(ctx);
      if (ms?.bypass && allMounted(ctx, ms)) {
        const pos = JSON.stringify({ hex: ms.bypass.hex, sides: ms.bypass.sides, at: ms.bypass.at, base: ms.bypass.base } satisfies StraddlePos);
        const ids = new Set<PieceId>([...ms.units, ...ms.units.map((u) => horseOf(ctx, u)).filter((h): h is PieceId => !!h), ...ledHorses(ctx)]);
        for (const id of [...ids].sort()) if (ctx.state.pieces[id]?.loc.kind === 'hex') setTags(ctx, id, { [CAV_BYPASS]: pos });
      }
      next?.(ctx);
    });
    // Out of that Bypass: moved to another hex, or a move that is no longer in Bypass of the hex.
    r.on<{ id: PieceId; loc: Piece['loc'] }>({
      id: 'asl.cav.bypassLeft',
      event: 'piece.moved',
      handler(ctx, ev) {
        const pos = straddleOf(ctx.state.pieces[ev.payload.id]);
        if (pos && (ev.payload.loc.kind !== 'hex' || ev.payload.loc.hex !== pos.hex)) setTags(ctx, ev.payload.id, { [CAV_BYPASS]: null });
      },
    });
    r.on<{ state: MoveState | null }>({
      id: 'asl.cav.bypassMoved',
      event: 'sk1.move.state',
      handler(ctx, ev) {
        const ms = ev.payload.state;
        if (!ms) return;
        for (const u of ms.units) {
          const pos = straddleOf(ctx.state.pieces[u]);
          if (pos && ms.bypass?.hex !== pos.hex) {
            setTags(ctx, u, { [CAV_BYPASS]: null });
            const h = horseOf(ctx, u);
            if (h && straddleOf(ctx.state.pieces[h])) setTags(ctx, h, { [CAV_BYPASS]: null });
          }
        }
      },
    });
    // A unit that dismounts there is Infantry, which does not stay in Bypass (A4.32); the Horse stays.
    r.afterAction({
      id: 'asl.cav.bypassInfantry',
      priority: 56,
      run(ctx) {
        for (const p of Object.values(ctx.state.pieces).sort(byId)) if (p.tags[CAV_BYPASS] !== undefined && !isHorse(ctx, p.id) && !isCavalry(ctx, p.id)) setTags(ctx, p.id, { [CAV_BYPASS]: null });
      },
    });
  },
};

/** Two HS Horses become one squad Horse (A13.32): `keep` grows, `gone`'s SMC Riders move onto it, `gone` leaves play. */
function mergeHorses(ctx: Ctx, keep: PieceId, gone: PieceId) {
  for (const u of ridersOf(ctx, gone)) setTags(ctx, u, { [CAV_HORSE]: keep });
  const a = pieceOf(ctx, keep);
  const b = pieceOf(ctx, gone);
  const moved = Math.max(Number(a.tags[HORSE_MOVED] ?? 0), Number(b.tags[HORSE_MOVED] ?? 0));
  ctx.emit('piece.replaced', { id: keep, defId: 'x.horse3', from: a.defId, reason: 'recombine' });
  if (moved > 0) setTags(ctx, keep, { [HORSE_MOVED]: moved });
  ctx.emit('piece.eliminated', { id: gone, reason: 'Recombined into a squad Horse (ASLRB A13.32)' });
  setTags(ctx, gone, { recombined: true });
  ctx.emit(CAV_HORSE_SPLIT_EVENT, { horse: keep, from: a.defId, into: [keep], merged: gone, why: 'Recombined (ASLRB A13.32)', kind: 'recombine' });
}

