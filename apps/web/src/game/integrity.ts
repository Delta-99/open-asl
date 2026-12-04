import type { Decision, QueryEnv, SideId } from '@asl/engine';
import { INTEGRITY_REGAIN_DECISION, checkCases, elrGroups, groupElr, integrityOf, sideSetup, statics, type IntegrityCase, type RegainQuestion } from '@asl/rules';

/*
 * Full ASL Battlefield Integrity in the app (ASLRB A16): the HUD's BI cell and the current ELR, and the regain question's
 * text. Pure functions of the game state; no hidden unit is named or located (A12.3): the cases say what applies, never
 * which leader or which Gun. The Starter Kit has no Battlefield Integrity, so none of this shows there.
 */

/** A side's ELR as the HUD shows it: the card's number and the current one (A16.2, A20.4), per nationality the card lists. */
export interface ElrShown {
  nationality: string;
  printed: number;
  current: number;
}
export function elrShown(env: QueryEnv, side: SideId): ElrShown[] {
  const s = sideSetup(env, side);
  const nats = [s.nationality, ...Object.keys(s.elrs ?? {}).filter((n) => n !== s.nationality)];
  return nats.map((n) => {
    const printed = s.elrs?.[n] ?? s.elr;
    return { nationality: n, printed, current: env.query('side.elr', { side, nationality: n }, printed) };
  });
}

/** The HUD's Battlefield Integrity cell of a side, or null without it: "4/9" (tally / base), the losses, and its tooltip. */
export interface IntegrityCell {
  tally: number;
  base: number;
  losses: number;
  text: string;
  tip: string;
}
export function integrityCell(env: QueryEnv, side: SideId): IntegrityCell | null {
  const s = integrityOf(env, side);
  if (!s) return null;
  const name = statics(env).scenario.sides.find((x) => x.side === side)?.name ?? side;
  const next = checkCases(env, side, s.losses + 1);
  const lost = elrGroups(env, side).filter((g) => (s.elrLost[g] ?? 0) > 0);
  const tip = [
    `${name} Battlefield Integrity (ASLRB A16): Casualty Tally ${s.tally} BPV of an Integrity Base of ${s.base}; ${s.losses} Previous Integrity Base Loss${s.losses === 1 ? '' : 'es'}.`,
    `When the tally reaches the base the ${name} side checks at once; a Final DR ≥ 12 lowers its ELR by one (A16.2, A16.21).`,
    `The next check: ${next.map((c) => c.label).join(', ')} (net ${signed(next.reduce((n, c) => n + c.drm, 0))}).`,
    ...(lost.length ? [`ELR lost to Integrity Checks: ${lost.map((g) => `${g === 'side' ? name : g === 'underlined' ? 'underlined Morale' : g} ${s.elrLost[g]} (now ${groupElr(env, side, g)})`).join(', ')}; one level back on a regain Final DR ≤ 2 (A16.3).`] : []),
  ].join('\n');
  return { tally: s.tally, base: s.base, losses: s.losses, text: `${s.tally}/${s.base}${s.losses ? ` · ${s.losses} loss${s.losses === 1 ? '' : 'es'}` : ''}`, tip };
}

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** The regain attempt the viewer (`owner`) is asked now (A16.3), with the Modal's text; else null. */
export interface RegainAsk {
  title: string;
  lines: string[];
  cases: IntegrityCase[];
}
export function regainAsk(env: QueryEnv, d: Decision | null | undefined, owner: SideId | null | undefined): RegainAsk | null {
  if (!d || d.kind !== INTEGRITY_REGAIN_DECISION || !owner || d.owner !== owner) return null;
  const q = d.data as unknown as RegainQuestion;
  const s = integrityOf(env, q.side);
  if (!s) return null;
  const cases = q.cases ?? [];
  const drm = cases.reduce((n, c) => n + c.drm, 0);
  const elr = elrShown(env, q.side)[0]!;
  const lostAny = Object.values(s.elrLost).some((n) => n > 0);
  const why =
    q.trigger === 'reinforcements'
      ? `Your reinforcements have arrived${q.added ? `, raising the Integrity Base by ${q.added} to ${q.base} (A16.12)` : ''}: you may attempt once this Player Turn to regain ELR (A16.3).`
      : 'A leader of yours has just Battle Hardened: you may attempt at once to regain ELR (A16.3).';
  const success = lostAny
    ? `A Final DR ≤ 2 (a DR of ${2 - drm} or less) regains one level, ELR ${elr.current} → ${elr.current + 1}, and clears the +${s.losses} Integrity Base Loss DRM.`
    : `No ELR lost: a success (Final DR ≤ 2, a DR of ${2 - drm} or less) only clears the +${s.losses} Integrity Base Loss DRM (A16.3).`;
  return {
    title: 'Attempt to regain ELR?',
    lines: [why, success, cases.length ? `DRM (only the negative ones apply): ${cases.map((c) => c.label).join(', ')}.` : 'DRM: none (only negative DRM apply).', 'The chance cannot be kept for later (A16.3).'],
    cases,
  };
}
