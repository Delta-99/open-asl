import type { Piece } from '@asl/engine';

/** A lined-up shot must not mark a weapon that still has ROF as having exhausted it. */
export function declaredFireMarker(piece: Piece | undefined, phase: string, firstFire: boolean, directsRofOnly = false): string | null {
  if ((firstFire || phase === 'DFPh') && piece?.tags['rofFired'] !== undefined && !piece.tags['fire']) return null;
  if (firstFire) return piece?.tags['fire'] && !(piece.tags['fire'] === 'first' && directsRofOnly) ? 'Final' : 'First';
  return phase === 'PFPh' ? 'FirePrep' : phase === 'AFPh' ? 'FireAdv' : phase === 'DFPh' ? 'Final' : null;
}
