import type { Action, HexId, Piece, PieceId, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { hexOf } from '../common/pieces';
import { PHASE_DECISION } from '../common/turn';
import { ccHexes, ccUnits } from '../sk1/closeCombat';
import { isBroken, mmc, pieceOf, smc } from '../sk1/status';
import { isWreck, vehicle } from '../sk3/status';
import { attackCcv, resolveVsVehicle } from '../sk3/vehicleCc';
import { WRECK_BURNING_TAG } from './mgVehicles';

/*
 * Close Combat against a wreck (ASLRB D10.1): "A non-burning wreck may be attacked by either side, treating the wreck as if it
 * were still the original vehicle [EXC: for CC purposes it does not necessitate PAATC, cannot be Ambushed, and is considered CE
 * and Abandoned (and therefore Immobile and with no useable MG)]." The EXC is about CC, so CC is one of the attacks either
 * side may make: Infantry may attack an enemy wreck or one of its own side's. Full ASL only; no Starter Kit rule attacks a
 * wreck.
 * - Optional, never a CC Location: a wreck is no CC unit (`cc.units`), so a Location holding Infantry and a wreck only is never
 *   a CC Location of the CCPh's sequence, asks nobody, and never holds up the CCPh (which has no decision of its own when no
 *   CC Location is left). Instead either side declares its attack on a wreck ahead, at any phase decision of its own in the
 *   Player Turn before the CCPh (`cc.wreckPre`, toggled on and off): one MMC, a SMC, or an MMC with a SMC in the wreck's
 *   Location (A11.6, SK4 3.8). A declaration is its side's secret (redacted from every other viewer) until it resolves.
 * - As the CCPh ends, after its CC Locations, the declarations resolve with no prompt and the engine's dice: the phasing
 *   side's first, then the other side's. One lapses, logged, if the wreck burned meanwhile, the attackers are no longer free
 *   to attack it, or its Location became a CC Location or holds an enemy unit. The pending declarations (`asl.wreckCc.pre`)
 *   are cleared as the CCPh ends, and again as a Player Turn begins.
 * - Each unit attacks once per CCPh and each side attacks a wreck once (A11.1); a Location that held a CC or Melee in this
 *   CCPh, or holds an enemy unit, fights that instead (its units are not free to attack the wreck).
 * - No PAATC: a wreck is no manned AFV (the advance PAATC skips it, `sk1/advance.ts`), and none is taken here. No Ambush: no
 *   Ambush dr is made for an attack on a wreck.
 * - "Considered CE and Abandoned (and therefore Immobile and with no useable MG)": the CC DRM of an attack on it are -1 CE, -1
 *   immobile, -1 no usable MG, and -2 if the original vehicle was Open-Topped (A11.51).
 * - Resolved as a CC attack on a vehicle (`resolveVsVehicle`): being eliminated already, its only possible effect is to burn,
 *   at a Final DR ≤ half the CCV or a third die of 1 (A11.501; `asl/vehicleKills.ts`).
 * - Its record (`asl.wreckCc`: the CC Locations as the CCPh began, the units and wrecks that attacked or were attacked) is
 *   set in the CCPh and cleared as the CCPh ends.
 */

export const WRECK_CC_EXT = 'asl.wreckCc';
/** The other side's pending pre-declarations (secret to it until they resolve). */
export const WRECK_CC_PRE_EXT = 'asl.wreckCc.pre';
export const WRECK_CC_PRE_EVENT = 'asl.wreckCc.pre';
export const WRECK_CC_LAPSED_EVENT = 'asl.wreckCc.lapsed';
interface WreckCcRecord {
  ccLocs: string[];
  /** Units that attacked, and `side:wreck` for each side's attack on a wreck. */
  used: string[];
}
export interface WreckCcDecl {
  side: SideId;
  attackers: PieceId[];
  wreck: PieceId;
}
interface WreckCcPre {
  decls: WreckCcDecl[];
}
export type WreckCcPreAction = Action & { type: 'cc.wreckPre'; attackers: PieceId[]; wreck: PieceId };
/** `pre`: declaring ahead, before the CCPh; `resolve`: the declaration as the CCPh ends. */
export type WreckCcMode = 'pre' | 'resolve';

/** A non-burning wreck of a vehicle (D10.1). */
const ccWreck = (env: QueryEnv, p: Piece | undefined): p is Piece => !!p && p.loc.kind === 'hex' && isWreck(p) && p.tags[WRECK_BURNING_TAG] !== true && !!vehicle(env, p);
/** The wreck an attack targets, if it targets one. */
const wreckTarget = (env: QueryEnv, targets: PieceId[]): Piece | null => {
  for (const t of targets) {
    const p = env.state.pieces[t];
    if (ccWreck(env, p)) return p;
  }
  return null;
};
const recordOf = (env: QueryEnv): WreckCcRecord | undefined => env.state.ext[WRECK_CC_EXT] as WreckCcRecord | undefined;
/** The pending pre-declarations. */
export const wreckCcPending = (env: QueryEnv): WreckCcDecl[] => (env.state.ext[WRECK_CC_PRE_EXT] as WreckCcPre | undefined)?.decls ?? [];
const sameDecl = (d: WreckCcDecl, side: SideId, attackers: PieceId[], wreck: PieceId) => d.side === side && d.wreck === wreck && d.attackers.length === attackers.length && d.attackers.every((a) => attackers.includes(a));
/** Infantry of `side` on the ground in `hex`, able to attack in CC. */
const freeInfantry = (env: QueryEnv, side: SideId, hex: HexId) =>
  Object.values(env.state.pieces).filter((p) => p.side === side && p.loc.kind === 'hex' && p.loc.hex === hex && (mmc(env, p) || smc(env, p)) && !isBroken(p) && env.query('cc.mayAttack', { unit: p.id }, true));

/** Why `attackers` of `side` may not attack the wreck `wreck` in CC now (D10.1), or null. */
export function wreckCcIllegal(env: QueryEnv, side: SideId, attackers: PieceId[], wreck: PieceId, mode: WreckCcMode = 'pre'): string | null {
  if (mode === 'pre' && env.state.phase === 'CCPh') return 'An attack on a wreck is declared before the CCPh (ASLRB D10.1)';
  const w = env.state.pieces[wreck];
  if (!ccWreck(env, w)) return 'Only a non-burning wreck may be attacked in Close Combat (ASLRB D10.1)';
  const hex = hexOf(env.state, w)!;
  const rec = mode === 'pre' ? undefined : recordOf(env);
  if (rec?.used.includes(`${side}:${wreck}`)) return 'That wreck has been attacked in Close Combat this phase (ASLRB A11.1)';
  const m = env.state.hexMarkers[hex];
  if (rec?.ccLocs.includes(hex) || m?.['melee'] || m?.['cc']) return 'Its Location holds a Close Combat or Melee: its units fight that (ASLRB A11.1)';
  if (env.state.sides.some((s) => s !== side && ccUnits(env, hex, s).length > 0)) return 'An enemy unit is in its Location (ASLRB A11.1)';
  if (attackers.length === 0 || attackers.length > 2) return 'One or two units attack a wreck (ASLRB D10.1, A11.6)';
  if (new Set(attackers).size !== attackers.length) return 'A unit is named twice';
  const free = new Set(freeInfantry(env, side, hex).map((p) => p.id));
  for (const a of attackers) {
    const p = env.state.pieces[a];
    if (!p || p.side !== side) return 'Not your unit';
    if (p.loc.kind !== 'hex' || p.loc.hex !== hex) return 'Only Infantry in the wreck\'s Location attack it (ASLRB A11.1)';
    if (rec?.used.includes(a)) return 'That unit has attacked in Close Combat this phase (ASLRB A11.1)';
    if (!free.has(a)) return 'Only unbroken Infantry attack a wreck in Close Combat (ASLRB D10.1, A11.1)';
  }
  const ps = attackers.map((a) => pieceOf(env, a));
  if (ps.length === 2 && !(ps.some((p) => smc(env, p)) && ps.some((p) => mmc(env, p)))) return 'Two units may attack a wreck together only as an MMC with a SMC (ASLRB D10.1, A11.6)';
  return null;
}

/** Why `side` may not pre-declare (or cancel) this attack on a wreck now, or null; naming a pending one again cancels it. */
export function wreckCcPreIllegal(env: QueryEnv, side: SideId, attackers: PieceId[], wreck: PieceId): string | null {
  const pending = wreckCcPending(env).filter((d) => d.side === side);
  if (pending.some((d) => sameDecl(d, side, attackers, wreck))) return null;
  const why = wreckCcIllegal(env, side, attackers, wreck, 'pre');
  if (why) return why;
  if (pending.some((d) => d.wreck === wreck)) return 'An attack on that wreck is declared already: cancel it first (ASLRB A11.1)';
  if (pending.some((d) => d.attackers.some((a) => attackers.includes(a)))) return 'That unit is declared against a wreck already (ASLRB A11.1)';
  return null;
}

/** Every attack `side` could declare on a wreck now (one MMC, a SMC, an MMC with a SMC), each with its reason if refused (or its cancel). */
export function wreckCcCandidates(env: QueryEnv, side: SideId): { attackers: PieceId[]; wreck: PieceId; illegal: string | null }[] {
  if (env.state.phase === 'CCPh') return [];
  const out: { attackers: PieceId[]; wreck: PieceId; illegal: string | null }[] = [];
  const wrecks = Object.values(env.state.pieces).filter((p) => ccWreck(env, p)).sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const w of wrecks) {
    const hex = hexOf(env.state, w)!;
    const inf = Object.values(env.state.pieces)
      .filter((p) => p.side === side && p.loc.kind === 'hex' && p.loc.hex === hex && (mmc(env, p) || smc(env, p)))
      .sort((a, b) => (a.id < b.id ? -1 : 1));
    if (!inf.length) continue;
    const ms = inf.filter((p) => mmc(env, p));
    const ss = inf.filter((p) => smc(env, p));
    const groups: PieceId[][] = [...inf.map((p) => [p.id]), ...ms.flatMap((m) => ss.map((l) => [m.id, l.id]))];
    for (const g of groups) out.push({ attackers: g, wreck: w.id, illegal: wreckCcPreIllegal(env, side, g, w.id) });
  }
  return out;
}

export const aslWreckCcModule: RuleModule = {
  id: 'asl.wreckCc',
  ref: 'ASLRB D10.1',
  summary: 'Either side may declare a CC attack on a non-burning wreck, resolved as the CCPh ends, with no PAATC or Ambush, treating it as CE and Abandoned; it can only burn.',
  requires: ['sk1.cc', 'asl.vehicleKills'],
  install(r) {
    r.event<{ record: WreckCcRecord | null }>({
      type: 'asl.wreckCc.record',
      apply(d, p) {
        if (p.record) d.ext[WRECK_CC_EXT] = p.record;
        else delete d.ext[WRECK_CC_EXT];
      },
    });
    r.on<{ phase: string }>({
      id: 'asl.wreckCc.start',
      event: 'turn.phaseStarted',
      handler(ctx, ev) {
        if (ev.payload.phase === 'CCPh') ctx.emit('asl.wreckCc.record', { record: { ccLocs: ccHexes(ctx), used: [] } });
      },
    });
    r.on<{ phase: string }>({
      id: 'asl.wreckCc.end',
      event: 'turn.phaseEnded',
      handler(ctx, ev) {
        if (ev.payload.phase !== 'CCPh') return;
        // The declared attacks, the phasing side's first (no prompt; the engine's dice).
        const attacker = ctx.state.attacker;
        const decls = wreckCcPending(ctx);
        for (const decl of [...decls.filter((x) => x.side === attacker), ...decls.filter((x) => x.side !== attacker)]) {
          const why = wreckCcIllegal(ctx, decl.side, decl.attackers, decl.wreck, 'resolve');
          if (why) {
            ctx.emit(WRECK_CC_LAPSED_EVENT, { ...decl, reason: why });
            continue;
          }
          const rec = recordOf(ctx) ?? { ccLocs: [], used: [] };
          ctx.emit('asl.wreckCc.record', { record: { ...rec, used: [...rec.used, ...decl.attackers, `${decl.side}:${decl.wreck}`] } });
          resolveVsVehicle(ctx, decl.side, decl.attackers, decl.wreck);
        }
        if (wreckCcPending(ctx).length) ctx.emit(WRECK_CC_PRE_EVENT, { side: null, decls: [] });
        if (recordOf(ctx)) ctx.emit('asl.wreckCc.record', { record: null });
      },
    });
    // Nothing pending outlives a Player Turn, whatever ended the last one.
    r.on({
      id: 'asl.wreckCc.turn',
      event: 'turn.playerTurn',
      handler(ctx) {
        if (ctx.state.ext[WRECK_CC_PRE_EXT]) ctx.emit(WRECK_CC_PRE_EVENT, { side: null, decls: [] });
        if (recordOf(ctx)) ctx.emit('asl.wreckCc.record', { record: null });
      },
    });
    r.event<{ side: SideId | null; decls: WreckCcDecl[] }>({
      type: WRECK_CC_PRE_EVENT,
      apply(d, p) {
        if (p.decls.length) d.ext[WRECK_CC_PRE_EXT] = { decls: p.decls } satisfies WreckCcPre;
        else delete d.ext[WRECK_CC_PRE_EXT];
      },
    });
    r.event<WreckCcDecl & { reason: string }>({ type: WRECK_CC_LAPSED_EVENT, apply() {} });
    // A pre-declaration is its side's secret until it resolves: no other viewer sees it, or that one was made.
    r.redact({
      id: 'asl.wreckCc.redact',
      ext: WRECK_CC_PRE_EXT,
      redactExt(slice, viewer) {
        const decls = (slice as WreckCcPre).decls.filter((d) => d.side === viewer);
        return decls.length ? { decls } : undefined;
      },
      events: [WRECK_CC_PRE_EVENT],
      redactEvent(ev, viewer) {
        const p = ev.payload as { side: SideId | null; decls: WreckCcDecl[] };
        if (p.side === null) return { ...ev, payload: { side: null, decls: [] } };
        return viewer !== null && p.side === viewer ? { ...ev, payload: { side: p.side, decls: p.decls.filter((d) => d.side === viewer) } } : null;
      },
    });
    r.action<WreckCcPreAction>({
      type: 'cc.wreckPre',
      decisionKinds: [PHASE_DECISION],
      legal: (env, d) => wreckCcCandidates(env, d.owner).filter((c) => !c.illegal).map((c) => ({ type: 'cc.wreckPre' as const, attackers: c.attackers, wreck: c.wreck }) as WreckCcPreAction),
      validate: (env, a, d) => wreckCcPreIllegal(env, d.owner, a.attackers, a.wreck),
      resolve(ctx, a, d) {
        const all = wreckCcPending(ctx);
        const on = all.some((x) => sameDecl(x, d.owner, a.attackers, a.wreck));
        const decls = on ? all.filter((x) => !sameDecl(x, d.owner, a.attackers, a.wreck)) : [...all, { side: d.owner, attackers: [...a.attackers], wreck: a.wreck }];
        ctx.emit(WRECK_CC_PRE_EVENT, { side: d.owner, decls });
        // The phase decision stands as it was.
        ctx.popDecision();
        ctx.pushDecision({ kind: d.kind, owner: d.owner, deadlineClass: d.deadlineClass, ...(d.data ? { data: d.data } : {}) });
      },
    });
    // "considered CE and Abandoned (and therefore Immobile and with no useable MG)", and the original vehicle's Open Top.
    const wreckDrm = (id: string, label: string, drm: number, when: (w: Piece, env: QueryEnv) => boolean) =>
      r.contribute({
        id: `asl.wreckCc.drm.${id}`,
        query: 'cc.drm',
        ref: 'ASLRB D10.1, A11.51',
        label,
        when: ({ targets }, env) => {
          const w = targets.length === 1 ? wreckTarget(env, targets) : null;
          return !!w && when(w, env);
        },
        apply: (v) => v + drm,
      });
    wreckDrm('ce', '-1 vs a wreck, considered CE (ASLRB D10.1)', -1, () => true);
    wreckDrm('immobile', '-1 vs a wreck, considered Abandoned and so Immobile (ASLRB D10.1)', -1, () => true);
    wreckDrm('no-mg', '-1 vs a wreck, with no usable MG (ASLRB D10.1)', -1, () => true);
    wreckDrm('ot', '-2 vs a wreck of an Open-Topped AFV (ASLRB D10.1, A11.51)', -2, (w, env) => !!vehicle(env, w)?.openTopped);
    // The panel's preview: its CCV, as against the original vehicle.
    r.contribute({
      id: 'asl.wreckCc.preview',
      query: 'cc.vsVehicle',
      ref: 'ASLRB D10.1',
      when: ({ targets }, env) => targets.length === 1 && !!wreckTarget(env, targets),
      apply: (_v, { attackers }, env) => {
        const { ccv, explain } = attackCcv(env, attackers);
        return { ccv, notes: explain.map((e) => e.label) };
      },
    });
  },
};
