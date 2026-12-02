import type { GameEvent, Piece, QueryEnv, RuleModule, SideId } from '@asl/engine';
import { defOf, statics } from '../common/pieces';
import { isBroken } from '../sk1/status';

/**
 * Stealth and Lax (ASLRB A11.17, A11.18, A19.36), by SSR.
 *
 * - A11.17: "A SSR may bestow special powers of Stealth on Good Order troops"; such troops "receive a -1 drm to their
 *   Ambush status dr (11.4)" (and to the Concealment Growth, Searching and Search Casualties drs, which wait for the
 *   concealment rules, A12). The nationalities that are always Stealthy (ANZAC, Gurkhas, Finns, Partisans, Commandos,
 *   Japanese) are not in full ASL play.
 * - A11.18: "A SSR may penalize certain units as Lax"; "All Inexperienced Personnel are considered Lax" (A19.36); a Lax
 *   unit "must add +1 to its Ambush status dr". A Lax unit is never Stealthy (A11.17 "unless Lax").
 *
 * The scenario's `stealthy` / `lax` SSR names a side and, optionally, its counter types; the units carry the `stealthy` /
 * `lax` tag for the rest of the game, through Replacement and Reduction (the tag stays on the piece); with no counter types
 * named, a leader the side creates later is tagged as he comes on the map. The Ambush drm parts are in `asl/closeCombat.ts`.
 */

export const STEALTHY = 'stealthy';
export const LAX = 'lax';
export const STEALTHY_MODULE = 'stealthy';
export const LAX_MODULE = 'lax';
export interface StealthParams {
  side: SideId;
  /** The counter types concerned; every Personnel unit of the side when absent. */
  defs?: string[];
  rule?: string;
}

const paramsOf = (env: QueryEnv, module: string): StealthParams[] =>
  statics(env)
    .scenario.ssr.filter((s) => s.module === module && s.params)
    .map((s) => s.params as unknown as StealthParams);
const bySsr = (env: QueryEnv, module: string, side: SideId, defId: string) => paramsOf(env, module).some((q) => q.side === side && (!q.defs || q.defs.includes(defId)));

/** Lax: by SSR, Inexperienced (ASLRB A11.18, A19.36), or berserk ("Berserk units are always Lax (11.18) in CC", A15.432). */
export const isLax = (env: QueryEnv, p: Piece): boolean => p.tags[LAX] === true || p.tags['berserk'] === true || env.query('unit.inexperienced', { unit: p.id }, false);
/** Stealthy for the Ambush dr: by SSR, Good Order (here: not broken; the dr is made before any Melee), and not Lax (ASLRB A11.17). */
/** Stealthy: by SSR (the tag), or a hero or heroic leader, "always considered Stealthy" (ASLRB A15.24, A11.17). */
export const isStealthy = (env: QueryEnv, p: Piece): boolean =>
  (p.tags[STEALTHY] === true || p.tags['heroic'] === true || !!(defOf(env, p) as { hero?: unknown }).hero) && !isBroken(p) && !isLax(env, p);

export const aslStealthModule: RuleModule = {
  id: 'asl.stealth',
  ref: 'ASLRB A11.17, A11.18, A19.36',
  summary: 'Stealthy and Lax troops by SSR: the tags the Ambush drm reads.',
  requires: ['sk1.status'],
  install(r) {
    for (const [tag, module] of [
      [STEALTHY, STEALTHY_MODULE],
      [LAX, LAX_MODULE],
    ] as const) {
      // The SSR's units carry the tag as they come on the map (set up, or entering).
      r.replace<{ piece: Piece }>({
        id: `asl.stealth.${tag}`,
        event: 'piece.created',
        when: (env, ev) => ev.payload.piece.tags[tag] !== true && paramsOf(env, module).length > 0 && bySsr(env, module, ev.payload.piece.side, ev.payload.piece.defId),
        replace: (_env, ev) => [{ ...ev, payload: { ...ev.payload, piece: { ...ev.payload.piece, tags: { ...ev.payload.piece.tags, [tag]: true } } } } as GameEvent],
      });
    }
  },
};
