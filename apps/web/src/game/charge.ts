import type { Decision, HexId, PieceId, QueryEnv, SideId } from '@asl/engine';
import { BERSERK_KEEP, chargeGroups, chargeTargets, defLabel, hexName, hexOfLoc, keepChoices, levelOfLoc, moveState, statics } from '@asl/rules';
import { counterImage } from './assets';
import { unitShort } from './heatOfBattle';

/*
 * The berserk charge in the app (ASLRB A15.43, A15.431, A15.44, A15.45): the equidistant targets the owner picks among,
 * lit on the map; the 1-PP SW a berserk unit keeps within its IPC, asked on its wheel with the SW's counters; and Battle
 * Hardening instead of a charge that has no route. The steps of the route are the engine's legal steps, lit as any move's.
 */

export interface ChargeTargetMark {
  loc: string;
  hex: HexId;
  text: string;
}
export interface ChargeTargetView {
  units: PieceId[];
  targets: ChargeTargetMark[];
}

/**
 * The targets the owner may pick for the moving charge now (A15.43: "If equidistant, the ATTACKER may choose which of
 * those hexes he will charge"), as the map lights them; null when there is no choice to make (one nearest target, or one
 * picked already, or no charge moving).
 */
export function chargeTargetView(env: QueryEnv, d: Decision | null | undefined, owner: SideId | null | undefined): ChargeTargetView | null {
  if (!d || d.kind !== 'phase' || !owner || d.owner !== owner || env.state.attacker !== owner || !moveState(env)) return null;
  const t = chargeTargets(env);
  if (!t || t.picked || t.options.length < 2) return null;
  return {
    units: t.units,
    targets: t.options.map((loc) => ({ loc, hex: hexOfLoc(loc) as HexId, text: `charge target${levelOfLoc(loc) ? ` · level ${levelOfLoc(loc)}` : ''}` })),
  };
}

/** The action a click on `hex` takes during the pick: charge the target there (its lowest Location when several). */
export function chargeTargetClick(view: ChargeTargetView, hex: HexId): { type: 'charge.target'; target: string } | null {
  const t = view.targets.filter((x) => x.hex === hex).sort((a, b) => levelOfLoc(a.loc) - levelOfLoc(b.loc))[0];
  return t ? { type: 'charge.target', target: t.loc } : null;
}

/** The pointer over a hex during the pick. */
export function chargeTargetHover(env: QueryEnv, view: ChargeTargetView, hex: HexId): { text: string; barred: boolean } | null {
  const t = view.targets.find((x) => x.hex === hex);
  return t ? { text: `Charge this target (A15.43): ${hexName(env, hexOfLoc(t.loc))}${levelOfLoc(t.loc) ? ` level ${levelOfLoc(t.loc)}` : ''}. Click to charge it; only the steps toward it are then lit.`, barred: false } : null;
}

/** A wheel entry with its action, its counter art and the engine's reason when greyed. */
export interface ChargeEntry {
  label: string;
  icon: string;
  action: Record<string, unknown> & { type: string };
  hint: string;
  why: string | null;
  images?: { src: string; alt: string }[];
}

const swName = (env: QueryEnv, id: PieceId) => {
  const p = env.state.pieces[id];
  const d = p ? statics(env).counters[p.defId] : undefined;
  return d ? defLabel(d) : id;
};

/**
 * The 1-PP SW a berserk unit keeps (A15.431: "it must abandon any SW in excess of 1 PP and any 1 PP SW in excess of its
 * IPC"), asked on the wheel at its hex: one entry per set the engine allows, each with the SW's counters, greyed with the
 * engine's reason (`check` validates `berserk.keep`).
 */
export function keepEntries(env: QueryEnv, d: Decision | null | undefined, owner: SideId | null | undefined, hex: HexId, check: (a: ChargeEntry['action']) => string | null): ChargeEntry[] {
  if (!d || d.kind !== BERSERK_KEEP || !owner || d.owner !== owner) return [];
  const unit = (d.data as { unit: PieceId }).unit;
  const p = env.state.pieces[unit];
  if (!p || p.loc.kind !== 'hex' || p.loc.hex !== hex) return [];
  const all = ((d.data as { sw?: PieceId[] }).sw ?? []).slice().sort();
  const who = unitShort(env, p);
  return keepChoices(env, unit).map((keep) => {
    const action = { type: 'berserk.keep', keep };
    const dropped = all.filter((w) => !keep.includes(w));
    const images = keep.flatMap((w) => {
      const src = counterImage(env.state.pieces[w]?.defId ?? '', false);
      return src ? [{ src, alt: swName(env, w) }] : [];
    });
    return {
      label: keep.length ? `Keep ${keep.map((w) => swName(env, w)).join(', ')}` : 'Keep no SW',
      icon: '⚒',
      action,
      hint: `The ${who} charges with ${keep.length ? keep.map((w) => swName(env, w)).join(', ') : 'no SW'}${dropped.length ? ` and abandons ${dropped.map((w) => swName(env, w)).join(', ')} in its Location` : ''}: no 1-PP SW beyond its IPC (ASLRB A15.431)`,
      why: check(action),
      ...(images.length ? { images } : {}),
    };
  });
}

/** The map mark of the kept-SW question: the unit's hex. */
export function keepMark(env: QueryEnv, d: Decision | null | undefined, owner: SideId | null | undefined): { hex: HexId; text: string } | null {
  if (!d || d.kind !== BERSERK_KEEP || !owner || d.owner !== owner) return null;
  const p = env.state.pieces[(d.data as { unit: PieceId }).unit];
  return p?.loc.kind === 'hex' ? { hex: p.loc.hex as HexId, text: 'which SW does it keep? · wheel' } : null;
}

/**
 * "Battle Harden instead of charging" on the wheel of each berserk stack in `hex` due to charge (ASLRB A15.45: a charge with
 * no route to any Known enemy; A15.44: Battle Hardening instead), greyed with the engine's reason (`check` validates
 * `charge.harden`).
 */
export function chargeHardenEntries(env: QueryEnv, d: Decision | null | undefined, owner: SideId | null | undefined, hex: HexId, check: (a: ChargeEntry['action']) => string | null): ChargeEntry[] {
  if (!d || d.kind !== 'phase' || !owner || d.owner !== owner || env.state.phase !== 'MPh' || env.state.attacker !== owner || moveState(env)) return [];
  return chargeGroups(env)
    .filter((g) => {
      const p = env.state.pieces[g[0]!];
      return p?.loc.kind === 'hex' && p.loc.hex === hex;
    })
    .map((units) => {
      const action = { type: 'charge.harden', units };
      return {
        label: 'Battle Harden instead of charging (A15.45, A15.44)',
        icon: '▲',
        action,
        hint: `No route to any Known enemy unit in its LOS: ${units.map((u) => unitShort(env, env.state.pieces[u])).join(', ')} ${units.length > 1 ? 'are' : 'is'} no longer berserk and Battle Harden${units.length > 1 ? '' : 's'} instead (ASLRB A15.45, A15.44)`,
        why: check(action),
      };
    });
}
