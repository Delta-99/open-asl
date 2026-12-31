import type { Action, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import { mpText, boggedBeside, coveredArc, isWreck, mmc, pieceLabel, smc, towedGunOf, unhookAbandonedCost, unhookAbandonedOptions, vehicle, wreckPushCost, wrecksBeside } from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';
import type { TowEntry } from './towing';

/*
 * Full ASL wrecks and Bog on the wheel (ASLRB D8.3, D8.32, D10.1, D10.42): the moving AFV's entries to push a wreck in its
 * Location aside and to help a bogged friendly vehicle there, a crew's entry to unhook the Gun of an Abandoned vehicle, and
 * a wreck's name where a Vehicle Target Type shot names its target. Each entry is greyed with the engine's reason.
 */

type Check = (a: Omit<Action, 'side' | 'decisionId'>) => string | null;
const name = (env: QueryEnv, p: Piece | undefined) => pieceLabel(env, p).replace(/^\S+ /, '');
const entry = (label: string, hint: string, why: string | null, rest: Pick<TowEntry, 'action' | 'ring'>): TowEntry => (why ? { label, hint: why, disabled: true } : { label, hint, ...rest });

/** The moving vehicle `v`'s entries: push each wreck in its Location aside (D10.42), help each bogged friendly unbog (D8.3). */
export function wreckMoveEntries(env: QueryEnv, v: Piece, check: Check): TowEntry[] {
  const out: TowEntry[] = [];
  const cost = wreckPushCost(env, v.id);
  for (const w of wrecksBeside(env)) {
    const action = { type: 'vmove.pushWreck', wreck: w };
    out.push(entry(t('screen.wreck.push', { wreck: name(env, env.state.pieces[w]) }), t('screen.wreck.pushHint', { mp: mpText(cost), rule: ruleCite('wreckPush', true) }), check(action), { action }));
  }
  for (const b of boggedBeside(env)) {
    const action = { type: 'vmove.assistUnbog', target: b };
    out.push(entry(t('screen.wreck.assist', { vehicle: name(env, env.state.pieces[b]) }), t('screen.wreck.assistHint', { rule: ruleCite('bogAssist', true) }), check(action), { action }));
  }
  return out;
}

/** A crew's (HS's, squad's, five SMC's) entries to unhook the Gun an Abandoned vehicle in its hex tows (D8.32), the Gun's CA picked on the map. */
export function unhookAbandonedEntries(env: QueryEnv, units: Piece[], vehicles: Piece[], check: Check): TowEntry[] {
  const out: TowEntry[] = [];
  const crews = units.filter((u) => !!mmc(env, u) && u.loc.kind === 'hex');
  for (const v of vehicles) {
    if (!v.tags['abandoned'] || isWreck(v) || !vehicle(env, v)) continue;
    const g = towedGunOf(env, v.id);
    if (!g) continue;
    for (const c of crews) {
      if (c.side !== g.side) continue;
      const current = coveredArc(g);
      const base = { type: 'tow.unhookAbandoned', vehicle: v.id, crew: c.id };
      const label = t('screen.wreck.unhookAbandoned', { gun: name(env, g), vehicle: name(env, v) });
      out.push(
        entry(crews.length > 1 ? `${name(env, c)}: ${label}` : label, t('screen.wreck.unhookAbandonedHint', { mf: mpText(unhookAbandonedCost(env, c.id, g.id)), rule: ruleCite('unhookAbandoned', true) }), check(base), {
          ring: { gun: g.id, current, action: (spine) => ({ ...base, ...(spine === current ? {} : { ca: spine }) }) },
        }),
      );
    }
    // Five SMC as a crew (C10.111): one entry per group the engine allows, led by a selected SMC; greyed with the reason if none.
    const smcs = units.filter((u) => !!smc(env, u) && u.loc.kind === 'hex' && u.side === g.side);
    if (!smcs.length) continue;
    const ids = new Set(smcs.map((u) => u.id));
    const groups = unhookAbandonedOptions(env).filter((o) => o.vehicle === v.id && o.smc && ids.has(o.crew));
    const label = t('screen.wreck.unhookAbandonedSmc', { gun: name(env, g), vehicle: name(env, v) });
    const hint = (lead: PieceId) => t('screen.wreck.unhookAbandonedHint', { mf: mpText(unhookAbandonedCost(env, lead, g.id)), rule: ruleCite('unhookAbandoned', true) });
    if (!groups.length) {
      out.push(entry(label, '', check({ type: 'tow.unhookAbandoned', vehicle: v.id, crew: smcs[0]!.id, smc: [] }) ?? t('screen.wreck.unhookAbandonedSmcNone'), {}));
      continue;
    }
    for (const o of groups) {
      const current = coveredArc(g);
      const base = { type: 'tow.unhookAbandoned', vehicle: v.id, crew: o.crew, smc: o.smc };
      const who = [o.crew, ...o.smc!].map((id) => name(env, env.state.pieces[id])).join(', ');
      out.push(entry(groups.length > 1 ? `${who}: ${label}` : label, hint(o.crew), check(base), { ring: { gun: g.id, current, action: (spine) => ({ ...base, ...(spine === current ? {} : { ca: spine }) }) } }));
    }
  }
  return out;
}

/** A Vehicle Target Type target's name on the wheel: a wreck says so, and that only a burn has an effect (D10.1). */
export function vttTargetLabel(env: QueryEnv, id: PieceId, label: string): string {
  const p = env.state.pieces[id];
  return p && isWreck(p) ? t('screen.wreck.targetLabel', { name: label, rule: ruleCite('wreckTarget', true) }) : label;
}

/** Whether a Vehicle Target Type shot of `side` may aim at a wreck in `loc` (D10.1): so the hex is a target though no enemy unit is there. */
export const wreckTargetAt = (env: QueryEnv, loc: string, side: SideId): boolean => env.query('ordnance.wreckTargets', { target: loc, side }, [] as PieceId[]).length > 0;

/**
 * Why the moving vehicle's "Point turret toward…" entry is greyed, or null: the engine's reason when it refuses every other
 * turret spine, as for an AFV assisting, or assisted in, a Bog Removal (ASLRB D8.3 "may not change CA throughout their MPh").
 */
export function turretEntryRefusal(check: Check, tca: number): string | null {
  const why = [1, 2, 3, 4, 5].map((k) => check({ type: 'vmove.turret', tca: (tca + k) % 6 } as Omit<Action, 'side' | 'decisionId'>));
  return why.every((w) => !!w) ? why[0]! : null;
}
