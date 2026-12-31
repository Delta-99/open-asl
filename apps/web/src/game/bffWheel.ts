import type { HexId } from '@asl/engine';

/**
 * What a right-click on `hex` offers while a moving vehicle has a Bounding First Fire shot lined up (SK4 3.3.2.2):
 * the MA's shot ('gun': fire, preview, cancel) or the picked MGs' ('mg'), at any hex but the mover's own. Null leaves
 * the wheel as usual: the mover's own hex keeps its move orders (stop, delay, turn). Full ASL: the MA's shot is offered on
 * its own hex too when enemy units share it (`enemyHere`: in Bypass of their obstacle, ASLRB D2.3, C5.33, D7.21).
 */
export function bffWheelKind(o: { decisionKind: string | undefined; phase: string; moverHex: HexId | null | undefined; vehicle: boolean; hex: HexId; gunLinedUp: boolean; mgMode: boolean; enemyHere?: boolean }): 'gun' | 'mg' | null {
  if (o.decisionKind !== 'phase' || o.phase !== 'MPh' || !o.vehicle) return null;
  if (o.hex === o.moverHex) return o.gunLinedUp && o.enemyHere ? 'gun' : null;
  return o.gunLinedUp ? 'gun' : o.mgMode ? 'mg' : null;
}
