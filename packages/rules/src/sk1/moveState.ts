import type { PieceId, QueryEnv } from '@asl/engine';
import type { MoveState } from './movement';
import { locId, type LocId, type SubLoc } from '../common/location';

/** The `ext` key under which the movement module keeps the moving stack's state. */
export const MOVE = 'sk1.move';

/** The stack now moving (MPh), if any. */
export const moveState = (env: QueryEnv) => env.state.ext[MOVE] as MoveState | undefined;

/** The Location the moving stack is in (ASLRB A2.8: its hex and `level`, or its `sub`-Location), or null while offboard. */
export const moveLoc = (ms: Pick<MoveState, 'hex' | 'level'> & { sub?: SubLoc }): LocId | null => (ms.hex ? locId(ms.hex, ms.level, ms.sub) : null);

/**
 * What Defensive First Fire at the moving stack attacks: its moving units and those broken or pinned in this
 * Location by earlier Defensive First Fire (`stopped`; SK1 3.3.1, ASLRB A8.14), as long as they are still on the map. Those
 * the stack leaves behind are no longer targets: their MPh ends as soon as another unit moves (ASLRB A7.83, A8.1).
 */
export const firstFireTargets = (env: QueryEnv, ms: MoveState): PieceId[] =>
  [...new Set([...ms.units, ...(ms.stopped ?? []), ...armoredAssaultTargets(env, ms)])].filter((u) => env.state.pieces[u]?.loc.kind === 'hex');

/**
 * What a Defensive First Fire shot by `firers` at the moving stack attacks: its First Fire targets, less Infantry in Armored
 * Assault those firers have already fired at as often as the MF they spent in this Location allow. Q&A to A8.3 & D9.31: the AFV
 * spends three MP to enter a hex, the Infantry one; an enemy unit that has First Fired once may fire again, "but the second
 * shot could only affect the AFV". Each count rounds down, with a minimum of one (A8.3). Never in the Starter Kit.
 */
export function firstFireShotTargets(env: QueryEnv, ms: MoveState, firers: PieceId[]): PieceId[] {
  const all = firstFireTargets(env, ms);
  const aa = ms.armoredAssault;
  if (!aa?.mfHere) return all;
  const fired = Math.max(0, ...firers.map((id) => ms.firedHere[id] ?? 0));
  return all.filter((u) => !aa.units.includes(u) || fired < Math.max(1, Math.floor(aa.mfHere![u] ?? 0)));
}

/** Full ASL: the Infantry moving with the AFV in Armored Assault, once they have entered a hex with it (ASLRB D9.31, Q&A to A8.1 & D9.31). */
function armoredAssaultTargets(env: QueryEnv, ms: MoveState): PieceId[] {
  const aa = ms.armoredAssault;
  if (!aa?.exposed || aa.hex !== ms.hex) return [];
  return aa.units.filter((u) => { const p = env.state.pieces[u]; return p?.loc.kind === 'hex' && p.loc.hex === ms.hex; });
}

/**
 * Identity of the moving stack's current MF/MP expenditure, for the Mandatory Fire Group rule: same-hex
 * units must combine only against "the same target (i.e., at both the same Location and the same unit and
 * the same 'simultaneous' MF/MP expenditure)" (ASLRB A7.55; SK4 glossary "or moving stack on the same
 * expenditure"; SK1 1.2.4 "at both the same hex and at the same unit"). The stack is named by its move's number
 * (`MoveState.stack`: units it loses on the way do not make it a new target) and the expenditure by its count.
 * The key holds no piece id: the fire log and other records keyed by it go to both players, and a concealed or hidden
 * mover's id must not reach the enemy (SK4 8.3, ASLRB A12.1); a view without the movers must still find the same
 * key, so its own legality checks agree with the full state's.
 */
export function expenditureKey(env: QueryEnv): string | undefined {
  const ms = moveState(env);
  if (!ms) return undefined;
  // A state built without the event that numbers a move (a hand-made position) falls back to the movers' ids.
  const stack = ms.stack !== undefined ? `m${ms.stack}` : [...(ms.started ?? ms.units)].sort().join('+');
  return `${stack}#${ms.trail?.length ?? 0}`;
}
