import type { Action, Piece, QueryEnv } from '@asl/engine';
import { inherentSwOf, malfunctionable, mmc, pieceLabel, rearmable, scroungeableWeapons, smc, sourceIllegal, vehicle } from '@asl/rules';
import { t } from '../i18n';

/**
 * Full ASL wheel entries for what a vehicle's crew does as it leaves, and for scrounging (ASLRB D5.41, D5.411, D10.5):
 * each runs its action, or is greyed with the engine's reason.
 */
export interface CrewEntry {
  label: string;
  hint: string;
  disabled?: boolean;
  action?: Omit<Action, 'side' | 'decisionId'>;
}
type Check = (a: Omit<Action, 'side' | 'decisionId'>) => string | null;

const name = (env: QueryEnv, p: Piece | undefined) => pieceLabel(env, p).replace(/^\S+ /, '');
const entry = (label: string, hint: string, why: string | null, action: CrewEntry['action']): CrewEntry => (why ? { label, hint: why, disabled: true } : { label, hint, action });

/** What `v` has to scrounge (D10.5, D10.51): "BMG, AAMG and ATR"; an ATR MA (British Vehicle Note Q) is named as the ATR it becomes. */
export function scroungeWeaponsText(env: QueryEnv, v: Piece): string {
  const names = [...new Set(scroungeableWeapons(env, v).map((k) => (k === 'MA' ? 'ATR' : k === 'AAMG2' ? 'AAMG' : k === 'carried' ? (inherentSwOf(env, v) ?? 'SW') : k)))];
  if (!names.length) return t('screen.crew.scroungeAny');
  return names.length > 1 ? t('screen.list.and', { list: names.slice(0, -1).join(', '), last: names[names.length - 1]! }) : names[0]!;
}

/**
 * The abandoning crew's options (D5.411, Q&A D5.41): leave the vehicle a non-burning wreck, malfunction all its working
 * weapons, or scrounge it at once. Offered beside the plain Abandon entry while that one is open.
 */
export function abandonOptionEntries(env: QueryEnv, v: Piece, check: Check): CrewEntry[] {
  if (v.tags['abandoned'] || !vehicle(env, v)) return [];
  const base = { type: 'vehicle.abandon', vehicle: v.id };
  if (check(base)) return [];
  const out: CrewEntry[] = [];
  const wreck = { ...base, destroy: 'wreck' };
  out.push(entry(t('screen.crew.abandonWreck', { vehicle: name(env, v) }), t('screen.crew.abandonWreckHint'), check(wreck), wreck));
  const weapons = malfunctionable(env, v);
  if (weapons.length) {
    const malf = { ...base, destroy: weapons };
    out.push(entry(t('screen.crew.abandonMalf', { weapons: weapons.join(', ') }), t('screen.crew.abandonMalfHint'), check(malf), malf));
  }
  if (scroungeableWeapons(env, v).length) {
    const scrounge = { ...base, scrounge: true };
    const weapons = scroungeWeaponsText(env, v);
    out.push(entry(t('screen.crew.abandonScrounge', { weapons }), t('screen.crew.abandonScroungeHint', { weapons }), check(scrounge), scrounge));
  }
  return out;
}

/**
 * In the side's RPh, each of its Infantry MMC here may scrounge each wreck or Abandoned vehicle here (D10.5): one entry per
 * pair, and from an AFV one per Unarmed unit it would rearm. A vehicle with nothing left shows greyed with its reason.
 */
export function scroungeEntries(env: QueryEnv, units: Piece[], vehicles: Piece[], check: Check): CrewEntry[] {
  const out: CrewEntry[] = [];
  for (const v of vehicles) {
    if (!vehicle(env, v) || !(v.tags['wreck'] || v.tags['abandoned'])) continue;
    const src = sourceIllegal(env, v);
    if (src) {
      out.push({ label: t('screen.crew.scrounge', { vehicle: name(env, v) }), hint: src, disabled: true });
      continue;
    }
    for (const u of units) {
      const a = { type: 'rally.scrounge', unit: u.id, vehicle: v.id };
      const label = t('screen.crew.scroungeBy', { unit: name(env, u), vehicle: name(env, v) });
      const unarmed = rearmable(env, v, u.side);
      const hint = t('screen.crew.scroungeHint', { weapons: scroungeWeaponsText(env, v) });
      if (unarmed.length < 2) out.push(entry(label, hint, check(a), a));
      else for (const r of unarmed) {
        const b = { ...a, rearm: r.id };
        out.push(entry(`${label}${t('screen.crew.rearming', { unit: name(env, r) })}`, hint, check(b), b));
      }
    }
  }
  return out;
}

/**
 * A squad or HS of the stack may man an Abandoned vehicle here as its Temporary crew (D5.42, A21.22): a squad is exchanged
 * for a HS that enters, the vehicle's MP are halved and its weapons used as captured. A crew counter has its own entry
 * (`crewEntries`). A SMC may man it alone, with A21.22's limits, and two or more SMC of the stack together, as a HS (an
 * Infantry crew when all are heroes).
 */
export function manEntries(env: QueryEnv, units: Piece[], vehicles: Piece[], check: Check): CrewEntry[] {
  const out: CrewEntry[] = [];
  const open = vehicles.filter((v) => !!vehicle(env, v) && !!v.tags['abandoned'] && !v.tags['wreck']);
  for (const u of units) {
    const k = mmc(env, u)?.kind;
    const leader = !!smc(env, u);
    if (k !== 'squad' && k !== 'hs' && !leader) continue;
    for (const v of open) {
      if (v.side !== u.side) continue;
      const a = { type: 'move.reenter', crew: u.id, vehicle: v.id };
      out.push(entry(t('screen.crew.man', { unit: name(env, u), vehicle: name(env, v) }), t(leader ? 'screen.crew.manSmcHint' : 'screen.crew.manHint'), check(a), a));
    }
  }
  const smcs = units.filter((u) => !!smc(env, u));
  if (smcs.length > 1) {
    for (const v of open) {
      if (v.side !== smcs[0]!.side) continue;
      const a = { type: 'move.reenter', crew: smcs[0]!.id, vehicle: v.id, smc: smcs.slice(1).map((u) => u.id) };
      out.push(entry(t('screen.crew.manSmcAll', { n: smcs.length, vehicle: name(env, v) }), t('screen.crew.manSmcAllHint'), check(a), a));
    }
  }
  return out;
}
