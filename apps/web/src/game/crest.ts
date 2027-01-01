import type { HexId, PieceId, QueryEnv } from '@asl/engine';
import { acrossSide, advanceTerms, crestDirOf, crestLocs, hexNamer, hexOfLoc, isGroundLoc, locOf, moveState, mpText, statics, type MoveState } from '@asl/rules';
import { t } from '../i18n';

/*
 * Crest status (ASLRB B20.9-B20.93) on the wheels: a Depression hex is entered INTO the Depression or, across the hexside
 * crossed, in Crest status facing it; from IN the Depression Crest status is claimed facing any hexside it may face; from
 * Crest status the unit goes back INTO the Depression. Every entry the move or advance could take is offered, greyed with
 * the engine's reason where it may not.
 */

export interface CrestEntry {
  label: string;
  hint: string;
  disabled: string | null;
  action: { type: 'move.step'; to: string } | { type: 'advance'; units: PieceId[]; to: string };
}

/** The hex a Crest Location faces: across its middle protected hexside (B20.91). */
export function crestFacing(env: QueryEnv, loc: string): HexId | null {
  const k = crestDirOf(loc);
  return k === null ? null : (acrossSide(statics(env).map, hexOfLoc(loc), k) ?? null);
}

/** "Crest status in K4, facing J4" / "IN the Depression of K4": a Location of a Depression hex in words. */
export function crestLocWords(env: QueryEnv, loc: string): string | null {
  const name = hexNamer(env);
  const hex = hexOfLoc(loc);
  const facing = crestFacing(env, loc);
  if (facing) return t('game.crest.locFacing', { hex: name(hex), facing: name(facing) });
  return isGroundLoc(loc) && crestLocs(env, hex).length ? t('game.crest.locIn', { hex: name(hex) }) : null;
}

/** The Locations of `hex` a Crest wheel offers from `from`: INTO it, and the Crest statuses one could claim there. */
function targets(env: QueryEnv, from: string | null, hex: HexId): string[] {
  const crests = crestLocs(env, hex);
  if (!crests.length) return [];
  if (from === hex) return crests;
  if (from && crestDirOf(from) !== null && hexOfLoc(from) === hex) return [hex];
  // From outside: the one Crest status facing the hexside crossed (others are never possible from here).
  const near = from ? hexOfLoc(from) : null;
  const facing = crests.filter((l) => crestFacing(env, l) === near);
  return [hex, ...facing];
}

function label(env: QueryEnv, to: string, cost: string | null): string {
  const name = hexNamer(env);
  const facing = crestFacing(env, to);
  if (facing) return cost === null ? t('game.crest.claim', { facing: name(facing) }) : t('game.crest.claimCost', { facing: name(facing), cost });
  return cost === null ? t('game.crest.into', { hex: name(hexOfLoc(to)) }) : t('game.crest.intoCost', { hex: name(hexOfLoc(to)), cost });
}

/**
 * The MPh wheel entries for the moving stack and the Depression `hex` (B20.91, B20.93), or [] where Crest status has
 * nothing to offer (no Depression, a vehicle, or nothing but one plain way in).
 */
export function crestMoveEntries(env: QueryEnv, hex: HexId, check: (a: Record<string, unknown>) => string | null): CrestEntry[] {
  const ms: MoveState | undefined = moveState(env);
  if (!ms?.hex || ms.vehicle || ms.manhandle) return [];
  const from = ms.sub || ms.level ? `${ms.hex}:${ms.sub ?? ms.level}` : ms.hex;
  const tos = targets(env, from, hex).filter((l) => l !== from);
  if (!tos.some((l) => crestDirOf(l) !== null || crestDirOf(from) !== null)) return [];
  return tos.map((to) => {
    const why = check({ type: 'move.step', to });
    const cost = why ? null : mpText(env.query('move.stepCost', { ms, to }, 1));
    return { label: label(env, to, cost), hint: why ?? (crestDirOf(to) !== null ? t('game.crest.claimHint') : t('game.crest.intoHint')), disabled: why, action: { type: 'move.step', to } };
  });
}

/** The APh wheel entries for `units` advancing into (or within) the Depression `hex` (B20.91, B20.93). */
export function crestAdvanceEntries(env: QueryEnv, units: PieceId[], hex: HexId, check: (a: Record<string, unknown>) => string | null): CrestEntry[] {
  const p = env.state.pieces[units[0]!];
  const from = p ? locOf(env.state, p) : null;
  if (!from) return [];
  const tos = targets(env, from, hex).filter((l) => l !== from);
  if (!tos.some((l) => crestDirOf(l) !== null || crestDirOf(from) !== null)) return [];
  return tos.map((to) => {
    const why = check({ type: 'advance', units, to });
    const terms = why ? [] : advanceTerms(env, units, to);
    const cost = why ? null : mpText(Math.max(0, ...terms.map((x) => x.cost)));
    const cx = terms.some((x) => x.cx);
    return {
      label: label(env, to, cost),
      hint: why ?? (cx ? t('game.crest.advanceCxHint') : crestDirOf(to) !== null ? t('game.crest.claimHint') : t('game.crest.intoHint')),
      disabled: why,
      action: { type: 'advance', units, to },
    };
  });
}
