import type { Action, Piece, QueryEnv } from '@asl/engine';
import { hasTrailer, isCarrier, isHalftrackLike, passengersOf, passengersCe, pieceLabel, removablesOf, vehicle, weaponsAboard } from '@asl/rules';
import { t } from '../i18n';
import { ruleCite } from './ruleCites';

/*
 * Full ASL wheel entries for armored halftracks, Carriers, Removal and trailers (ASLRB D6.6-D6.66, D6.631, D6.8-D6.84,
 * C10.4; British Vehicle Note 38): each runs its action, or is greyed with the engine's reason.
 * - Passengers CE/BU (D5.33, D6.61): beside the vehicle's own CE/BU switch, while it carries Passengers.
 * - Abandon taking the Removable armament (D6.631): beside the other Abandon options, naming what goes.
 * - A Carrier crew's quick dismount (D6.83): while the Carrier moves, stopped.
 * - A Passenger's Removal as it unloads (D6.631).
 * - Disconnecting a trailer (British Vehicle Note 38).
 */
export interface TransportEntry {
  label: string;
  hint: string;
  disabled?: boolean;
  action?: Omit<Action, 'side' | 'decisionId'>;
}
type Check = (a: Omit<Action, 'side' | 'decisionId'>) => string | null;

const name = (env: QueryEnv, p: Piece | undefined) => pieceLabel(env, p).replace(/^\S+ /, '');
const entry = (label: string, hint: string, why: string | null, action: TransportEntry['action']): TransportEntry => (why ? { label, hint: why, disabled: true } : { label, hint, action });

/** The entries for vehicle `v` on its owner's wheel; `moving`: it is the vehicle moving now. */
export function transportEntries(env: QueryEnv, v: Piece, check: Check, moving: boolean): TransportEntry[] {
  const d = vehicle(env, v);
  if (!d || v.loc.kind !== 'hex' || v.tags['wreck']) return [];
  const out: TransportEntry[] = [];
  const vName = name(env, v);
  // Passengers CE/BU: an armored halftrack's with its crew; a Carrier's are always CE (no entry).
  if (isHalftrackLike(d) && !isCarrier(d) && passengersOf(env, v.id).length) {
    const ce = !passengersCe(env, v);
    const a = { type: 'vmove.paxCe', vehicle: v.id, ce };
    out.push(entry(t(ce ? 'screen.transport.paxCe' : 'screen.transport.paxBu', { vehicle: vName }), t('screen.transport.paxHint', { rule: ruleCite('paxCe', true) }), check(a), a));
  }
  // Abandon with the Removable armament, before it moves.
  if (!moving && !v.tags['abandoned'] && !v.tags['motion']) {
    const rem = removablesOf(env, v, 'crew');
    if (rem.length) {
      const a = { type: 'vehicle.abandon', vehicle: v.id, remove: rem.map((r) => r.weapon) };
      const what = rem.map((r) => `${r.weapon} → ${r.sw}${r.dm ? ' (dm)' : ''}`).join(', ');
      out.push(entry(t('screen.transport.abandonRemove', { vehicle: vName, weapons: what }), t('screen.transport.abandonRemoveHint', { rule: ruleCite('removal', true) }), check(a), a));
    }
  }
  // A Carrier's quick dismount, while it moves.
  if (moving && isCarrier(d) && !v.tags['abandoned']) {
    const a = { type: 'vehicle.abandon', vehicle: v.id, quick: true };
    out.push(entry(t('screen.transport.quickDismount', { vehicle: vName }), t('screen.transport.quickDismountHint', { rule: ruleCite('carrierHs', true) }), check(a), a));
    // It unloads as per D6.5, so it may take the SW lying in the Carrier along (Q&A to D6.5, D6.631 & D6.83).
    const loose = weaponsAboard(env, v.id).map((w) => w.id);
    if (loose.length) {
      const withSw = { ...a, sw: loose };
      out.push(entry(t('screen.transport.quickDismountSw', { vehicle: vName, weapons: loose.map((w) => name(env, env.state.pieces[w]!)).join(', ') }), t('screen.transport.quickDismountHint', { rule: ruleCite('carrierHs', true) }), check(withSw), withSw));
    }
  }
  // Passengers that unloaded from it this MPh Remove what they may.
  for (const p of Object.values(env.state.pieces).filter((x) => x.tags['unloadedFrom'] === v.id && x.side === v.side).sort((a, b) => (a.id < b.id ? -1 : 1)))
    for (const r of removablesOf(env, v, 'passenger')) {
      const a = { type: 'removal.passenger', unit: p.id, vehicle: v.id, weapon: r.weapon };
      out.push(entry(t('screen.transport.paxRemove', { unit: name(env, p), weapon: r.weapon, sw: `${r.sw}${r.dm ? ' (dm)' : ''}` }), t('screen.transport.paxRemoveHint', { rule: ruleCite('removal', true) }), check(a), a));
    }
  if (hasTrailer(env, v)) {
    const a = { type: 'trailer.disconnect', vehicle: v.id };
    out.push(entry(t('screen.transport.disconnect', { vehicle: vName }), t('screen.transport.disconnectHint', { rule: ruleCite('trailer', true) }), check(a), a));
  }
  return out;
}
