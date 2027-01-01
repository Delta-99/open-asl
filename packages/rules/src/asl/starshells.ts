import type { Action, Ctx, Cube, HexId, Piece, PieceId, QueryEnv, RuleBuilder, SideId } from '@asl/engine';
import { hexOfLoc, locOf, parseLoc, type LocId } from '../common/location';
import { otherSide, statics } from '../common/pieces';
import { PHASE_DECISION } from '../common/turn';
import { isKnownTo } from '../sk1/known';
import { FIRST_FIRE, moveState } from '../sk1/movement';
import { isGoodOrder, isPinned, mmc, smc } from '../sk1/status';
import type { LosTrace } from '../sk1/terrain';
import { isHidden } from '../sk2/status';
import { isConcealed } from '../sk4/status';
import { cloakKey, isCloaked, revealBeneathCz } from './concealment';
import { isPillboxLoc } from './fortifications';
import { interiorBuildingHex } from './levels';
import { obaStamp } from './oba';
import { posAt } from './obaMission';
import { addIllum, illumHexes, irPhaseStarted, irUseIllegal, isNight, nightExt, type NightExt } from './night';
import { uncloak } from './nightCloaking';
import { alongGrain } from './sniperTarget';
import { hexsideForDr } from './wind';

/*
 * Starshells (ASLRB E1.92-E1.923). Every side may fire them at night; no OB grants them.
 * - E1.92: in the PFPh by the ATTACKER, in Defensive First Fire or the DFPh by the DEFENDER; one attempt per hex per phase,
 *   by one leader, CE AFV or MMC in it (no night card gives an AFV, so leaders and MMC here).
 * - E1.921: the firer is Good Order, not pinned, TI or in a pillbox, and not in an Interior Building or subterranean
 *   Location. A leader first passes a Usage dr ≤ 4, an MMC ≤ 2, once a Player Turn. After the Player Turn of the scenario's
 *   first Starshell/IR, a non-leader fires one only at the start of the PFPh or enemy MPh (before any enemy unit moves).
 *   Firing one causes no Gunflash and costs no "?"; a hidden or Cloaked firer is placed on board beneath a "?".
 * - E1.91: none until the conditions of Initial Use are met (`irUseIllegal`).
 * - E1.922: placement by method 1 (the firer's hex, then one hex by a Random Direction dr), method 2 (a Gunflash, or a Known
 *   enemy unit < nine hexes away, in LOS, or a hex along that LOS, at most six hexes from the firer; the Random Direction DR's
 *   white Extent of Error halved FRU) or method 3 (any hex exactly three hexes away; the white dr in full).
 * - E1.923: it Illuminates every Location within three hexes (even placed offboard), until the end of the CCPh (the end of
 *   the Player Turn: `night.ts` clears Illumination as each Player Turn ends).
 */

export const STARSHELL_ACTION = 'asl.night.starshell';
export const STARSHELL_EVENT = 'asl.night.starshell';
export const STARSHELL_RANGE = 3;
export type StarshellMethod = 1 | 2 | 3;
export interface StarshellAction extends Action {
  type: typeof STARSHELL_ACTION;
  unit: PieceId;
  hex: HexId;
  method: StarshellMethod;
}

const turnKey = (env: QueryEnv) => `${env.state.turn}:${env.state.attacker}`;
const isLeader = (env: QueryEnv, p: Piece) => smc(env, p)?.leadership !== undefined && !(statics(env).counters[p.defId] as { hero?: unknown }).hero;

/** Whether `side` may fire Starshells in the current phase and decision (E1.92). */
function starshellPhase(env: QueryEnv, side: SideId, kind: string): boolean {
  const ph = env.state.phase;
  if (ph === 'PFPh') return side === env.state.attacker && kind === PHASE_DECISION;
  if (ph === 'DFPh') return side !== env.state.attacker && kind === PHASE_DECISION;
  // Defensive First Fire: whenever the DEFENDER is offered it, "without seeing a moving enemy unit".
  return ph === 'MPh' && side !== env.state.attacker && kind === FIRST_FIRE;
}

const losClear = (env: QueryEnv, from: LocId, to: LocId): boolean => from === to || env.query('los.trace', { from, to }, { clear: true, hindrance: 0, parts: [] } as LosTrace).clear;

/** E1.922 method 2: the Gunflash hexes, and the Known enemy unit hexes < nine hexes away, in the firer's LOS. */
export function starshellTargets(env: QueryEnv, side: SideId, from: LocId): HexId[] {
  const enemy = otherSide(env.state, side);
  const map = statics(env).map;
  const out = new Set<HexId>();
  for (const p of Object.values(env.state.pieces)) {
    if (p.side !== enemy || p.loc.kind !== 'hex' || isHidden(p) || !isKnownTo(env, p, side)) continue;
    const loc = locOf(env.state, p)!;
    if (map.distance(hexOfLoc(from), hexOfLoc(loc)) < 9 && losClear(env, from, loc)) out.add(hexOfLoc(loc));
  }
  for (const f of nightExt(env).flash ?? []) if (losClear(env, from, f.loc)) out.add(hexOfLoc(f.loc));
  return [...out].sort();
}

/** E1.922: the initial placement hexes `method` allows from `from`. */
export function starshellHexes(env: QueryEnv, side: SideId, from: LocId, method: StarshellMethod): HexId[] {
  const map = statics(env).map;
  const fromHex = hexOfLoc(from);
  if (method === 1) return [fromHex];
  if (method === 3) return [...map.hexes()].filter((h) => map.distance(fromHex, h.id) === 3).map((h) => h.id).sort();
  const out = new Set<HexId>();
  for (const t of starshellTargets(env, side, from)) {
    for (const step of map.lineSteps?.(fromHex, t) ?? []) for (const h of step) if (map.distance(fromHex, h) <= 6 && h !== fromHex) out.add(h);
    if (map.distance(fromHex, t) <= 6) out.add(t);
  }
  return [...out].sort();
}

/** Why `unit` may not fire a Starshell now (before any placement), or null (E1.91, E1.92, E1.921). */
export function starshellUnitIllegal(env: QueryEnv, side: SideId, unit: PieceId, kind = PHASE_DECISION): string | null {
  if (!isNight(env)) return 'Starshells are fired only at night (ASLRB E1.92)';
  const p = env.state.pieces[unit];
  if (!p || p.side !== side || p.loc.kind !== 'hex') return 'Choose a unit of yours on the map';
  if (!starshellPhase(env, side, kind)) return 'Starshells are fired in the PFPh by the ATTACKER, in Defensive First Fire or the DFPh by the DEFENDER (ASLRB E1.92)';
  const leader = isLeader(env, p);
  if (!leader && !mmc(env, p)) return 'Only a leader, a CE AFV or a MMC fires a Starshell (ASLRB E1.92)';
  if (!isGoodOrder(env, p) || isPinned(p) || p.tags['ti'] === true) return 'The firer must be Good Order, not pinned and not TI (ASLRB E1.921)';
  const loc = locOf(env.state, p)!;
  if (isPillboxLoc(loc)) return 'Not from a pillbox (ASLRB E1.921)';
  const { sub } = parseLoc(loc);
  if (sub === 'cave' || interiorBuildingHex(env, hexOfLoc(loc))) return 'Not from an Interior Building Hex or subterranean Location (ASLRB E1.921)';
  const ext = nightExt(env);
  if (ext.starTried?.[hexOfLoc(loc)] === obaStamp(env)) return 'One Starshell attempt per hex per phase (ASLRB E1.92)';
  const usage = ext.starUsage?.[unit];
  if (usage && usage.turn === turnKey(env) && !usage.ok) return 'It failed its Starshell Usage dr this Player Turn (ASLRB E1.921)';
  // E1.921: after the Player Turn of the first Starshell/IR, a non-leader only at the start of the PFPh/enemy MPh.
  if (!leader && ext.firstLight && ext.firstLight !== turnKey(env)) {
    const started = env.state.phase === 'PFPh' ? irPhaseStarted(env, side) : env.state.phase === 'MPh' ? Object.values(env.state.pieces).some((q) => q.side === env.state.attacker && q.tags['moved']) || !!moveState(env) : true;
    if (started) return 'After the first Starshell/IR, a non-leader fires one only at the start of the PFPh or enemy MPh (ASLRB E1.921)';
  }
  return irUseIllegal(env, side, loc);
}

/** Why `a` may not be fired, or null. */
export function starshellIllegal(env: QueryEnv, a: Pick<StarshellAction, 'side' | 'unit' | 'hex' | 'method'>, kind = PHASE_DECISION): string | null {
  const why = starshellUnitIllegal(env, a.side, a.unit, kind);
  if (why) return why;
  const from = locOf(env.state, env.state.pieces[a.unit]!)!;
  if (![1, 2, 3].includes(a.method)) return 'Choose a placement method (ASLRB E1.922)';
  if (!starshellHexes(env, a.side, from, a.method).includes(a.hex)) {
    return a.method === 2 ? 'Method 2: a Gunflash or a Known enemy unit within eight hexes in LOS, or a hex along that LOS, at most six hexes away (ASLRB E1.922)' : a.method === 3 ? 'Method 3: a hex exactly three hexes away (ASLRB E1.922)' : 'Method 1 starts in the firer\'s own hex (ASLRB E1.922)';
  }
  return null;
}

function setExt(ctx: Ctx, ext: NightExt) {
  ctx.emit('asl.night.state', { ext });
}

function resolveStarshell(ctx: Ctx, a: StarshellAction) {
  const p = ctx.state.pieces[a.unit]!;
  const from = locOf(ctx.state, p)!;
  const ext = nightExt(ctx);
  setExt(ctx, { ...ext, starTried: { ...(ext.starTried ?? {}), [hexOfLoc(from)]: obaStamp(ctx) } });
  // E1.921: a hidden or Cloaked firer is placed on board beneath a "?" as it makes the attempt (its Usage dr is part of
  // firing); no Gunflash, no other loss of "?".
  if (isHidden(p)) revealBeneathCz(ctx, p);
  if (isCloaked(p)) uncloak(ctx, p.side, from, 'attack', cloakKey(p));
  const leader = isLeader(ctx, p);
  const usage = nightExt(ctx).starUsage?.[a.unit];
  if (!usage || usage.turn !== turnKey(ctx)) {
    const dr = ctx.roll('Starshell Usage dr (E1.921)', 1).total;
    const ok = dr <= (leader ? 4 : 2);
    const e2 = nightExt(ctx);
    setExt(ctx, { ...e2, starUsage: { ...(e2.starUsage ?? {}), [a.unit]: { turn: turnKey(ctx), ok } } });
    ctx.emit(STARSHELL_EVENT, { side: a.side, unit: a.unit, usage: dr, ok });
    if (!ok) return;
  }
  const map = statics(ctx).map;
  const start = map.hex(a.hex)!.cube;
  let at: Cube;
  let dice: number[];
  if (a.method === 1) {
    const dr = ctx.roll('Starshell Random Direction dr (E1.922)', 1).total;
    dice = [dr];
    at = alongGrain(start, hexsideForDr(dr), 1);
  } else {
    const roll = ctx.roll('Starshell placement DR (E1.922)', 2);
    const [white, coloured] = roll.dice as [number, number];
    dice = [white, coloured];
    at = alongGrain(start, hexsideForDr(coloured), a.method === 2 ? Math.ceil(white / 2) : white);
  }
  const pos = posAt(ctx, at);
  const cube: Cube = { q: pos.q, r: pos.r, s: pos.s };
  addIllum(ctx, { at: cube, ...(pos.hex ? { hex: pos.hex } : {}), side: a.side, range: STARSHELL_RANGE });
  ctx.emit(STARSHELL_EVENT, { side: a.side, unit: a.unit, method: a.method, initial: a.hex, dice, at: pos, lit: illumHexes(ctx, cube, STARSHELL_RANGE) });
}

export function installStarshells(r: RuleBuilder) {
  r.event({ type: STARSHELL_EVENT, apply() {} });
  // A concealed firer is not named to the other side (A12.1): the hex shows where it was fired from.
  r.redact({
    id: 'asl.night.starshellRedact',
    events: [STARSHELL_EVENT],
    redactEvent: (ev, viewer, env) => {
      const p = ev.payload as { side: SideId; unit?: PieceId };
      const u = p.unit ? env.state.pieces[p.unit] : undefined;
      if (viewer === p.side || !u || !(isConcealed(u) || isHidden(u))) return ev;
      const { unit: _hidden, ...rest } = p;
      return { ...ev, payload: { ...rest, hex: u.loc.kind === 'hex' ? u.loc.hex : undefined } };
    },
  });
  r.action<StarshellAction>({
    type: STARSHELL_ACTION,
    decisionKinds: [PHASE_DECISION, FIRST_FIRE],
    legal(env, d) {
      if (!isNight(env) || !starshellPhase(env, d.owner, d.kind)) return [];
      const out: Omit<StarshellAction, 'side' | 'decisionId'>[] = [];
      const seen = new Set<HexId>();
      for (const p of Object.values(env.state.pieces).sort((x, y) => (x.id < y.id ? -1 : 1))) {
        if (p.side !== d.owner || p.loc.kind !== 'hex' || seen.has(p.loc.hex) || starshellUnitIllegal(env, d.owner, p.id, d.kind)) continue;
        seen.add(p.loc.hex);
        const from = locOf(env.state, p)!;
        // One offer per method: method 2 at its first target, method 3 one hex of the ring (the wheel picks any).
        for (const method of [1, 2, 3] as StarshellMethod[]) {
          const hexes = starshellHexes(env, d.owner, from, method);
          const hex = method === 2 ? starshellTargets(env, d.owner, from).find((t) => hexes.includes(t)) ?? hexes[0] : hexes[0];
          if (hex) out.push({ type: STARSHELL_ACTION, unit: p.id, hex, method });
        }
      }
      return out as StarshellAction[];
    },
    validate: (env, a, d) => starshellIllegal(env, a, d.kind),
    resolve: (ctx, a) => resolveStarshell(ctx, a),
  });
}
