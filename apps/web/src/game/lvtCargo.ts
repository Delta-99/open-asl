import type { Piece, QueryEnv } from '@asl/engine';
import { cargoOf, gun, isCargo, locOf, pieceLabel, towedGunOf, vehicle } from '@asl/rules';
import { t } from '../i18n';
import type { TowEntry } from './towing';

type Check = (a: { type: string; [k: string]: unknown }) => string | null;
const name = (env: QueryEnv, p: Piece | undefined) => pieceLabel(env, p).replace(/^\S+ /, '');
const entry = (label: string, hint: string, why: string | null, action: TowEntry['action']): TowEntry => (why ? { label, hint: why, disabled: true } : { label, hint, action });

/**
 * The LVT4's Gun and vehicle Passengers on the wheel (U.S. Vehicle Note 51): the Stopped LVT taken up loads a Gun its crew
 * holds here (alone, or with the crew) and unloads one aboard; a vehicle of ≤ 4 tons taken up in its Location drives on (a
 * heavier one sees the entry greyed);
 * between moves, a vehicle aboard drives off facing the LVT's VCA or its rear, or hooks up (or unhooks) a Gun aboard. Greyed entries show the engine's reason.
 */
export function lvtCargoEntries(env: QueryEnv, v: Piece, moving: boolean, check: Check): TowEntry[] {
  const out: TowEntry[] = [];
  const d = vehicle(env, v);
  if (!d || v.loc.kind !== 'hex') return out;
  const here = Object.values(env.state.pieces).filter((p) => p.side === v.side && p.loc.kind !== 'eliminated' && locOf(env.state, p) === locOf(env.state, v));
  if (d.rampPassengers && moving) {
    for (const g of here.filter((p) => p.loc.kind === 'held' && !!gun(env, p) && !gun(env, p)!.vehicle && !gun(env, p)!.light)) {
      const a = { type: 'lvt.loadGun', vehicle: v.id, gun: g.id };
      out.push(entry(t('game.lvtCargo.loadGun', { gun: name(env, g) }), t('game.lvtCargo.loadGunHint'), check(a), a));
      if (!check(a)) {
        const b = { ...a, load: true };
        out.push(entry(t('game.lvtCargo.loadGunCrew', { gun: name(env, g), crew: name(env, env.state.pieces[(g.loc as { by: string }).by]) }), t('game.lvtCargo.loadGunHint'), check(b), b));
      }
    }
    for (const g of cargoOf(env, v.id).filter((p) => !!gun(env, p))) {
      const a = { type: 'lvt.unloadGun', vehicle: v.id, gun: g.id };
      out.push(entry(t('game.lvtCargo.unloadGun', { gun: name(env, g) }), t('game.lvtCargo.unloadGunHint'), check(a), a));
    }
  }
  // Every vehicle but an LVT itself: one over 4 tons sees the entry greyed with the engine's reason (Note 51).
  if (moving && !d.rampPassengers)
    for (const lvt of here.filter((p) => p.id !== v.id && !!vehicle(env, p)?.rampPassengers)) {
      const a = { type: 'lvt.driveOn', lvt: lvt.id };
      out.push(entry(t('game.lvtCargo.driveOn', { lvt: name(env, lvt) }), t('game.lvtCargo.driveOnHint'), check(a), a));
    }
  if (d.rampPassengers && !moving)
    for (const c of cargoOf(env, v.id).filter((p) => isCargo(p) && !!vehicle(env, p))) {
      const a = { type: 'lvt.driveOff', vehicle: c.id };
      const why = check(a);
      out.push(entry(t('game.lvtCargo.driveOff', { vehicle: name(env, c) }), t('game.lvtCargo.driveOffHint'), why, a));
      if (!why) out.push(entry(t('game.lvtCargo.driveOffRear', { vehicle: name(env, c) }), t('game.lvtCargo.driveOffHint'), null, { ...a, rear: true }));
      // Note 51: a Gun (un)hooked while both are aboard.
      const towed = towedGunOf(env, c.id);
      if (towed) {
        const u = { type: 'lvt.unhookAboard', vehicle: c.id };
        out.push(entry(t('game.lvtCargo.unhookAboard', { gun: name(env, towed), vehicle: name(env, c) }), t('game.lvtCargo.hookAboardHint'), check(u), u));
      } else
        for (const g of cargoOf(env, v.id).filter((p) => !!gun(env, p))) {
          const h = { type: 'lvt.hookAboard', vehicle: c.id, gun: g.id };
          out.push(entry(t('game.lvtCargo.hookAboard', { gun: name(env, g), vehicle: name(env, c) }), t('game.lvtCargo.hookAboardHint'), check(h), h));
        }
    }
  return out;
}

/** The stack card's note of an LVT4's Gun and vehicle Passengers ("Carrying: 57L AT, Jeep"), or null with none. */
export function cargoNote(env: QueryEnv, v: Piece): string | null {
  const cs = cargoOf(env, v.id);
  return cs.length ? t('game.lvtCargo.carrying', { pieces: cs.map((p) => pieceLabel(env, p)).join(', ') }) : null;
}
