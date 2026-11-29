import type { HexId, PieceId } from '@asl/engine';

export interface RofChoiceItem {
  sw: PieceId;
  label: string;
  /** The weapon's hex (to line it up for another shot). */
  at: HexId;
  /** The attack's target hex, where the Residual FP would go. */
  target: HexId;
  /** The target hex as players name it (`hexName`: with its board letter on a map of several boards). */
  targetName: string;
  /** Residual FP giving the ROF up would leave there. */
  residual: number;
  /** The weapon can fire again at the stack from here (an infantry SW; Guns use their own menu). */
  canFire: boolean;
  /** Full ASL Spraying Fire: the Residual FP the same choice leaves in the second Location (ASLRB A8.24). */
  also?: { name: string; residual: number };
}

/** "2 Residual FP", or for a spray "2 Residual FP in K5 and 1 in K6" (ASLRB A8.24). */
const residualWords = (c: RofChoiceItem) =>
  c.also && c.also.residual > 0 ? (c.residual > 0 ? `${c.residual} Residual FP in ${c.targetName} and ${c.also.residual} in ${c.also.name}` : `${c.also.residual} Residual FP in ${c.also.name}`) : `${c.residual} Residual FP`;

/**
 * A weapon that kept its Rate of Fire in Defensive First Fire may give it up and leave the attack's
 * Residual FP instead (SK1 3.3.1: "a SW that ... chooses to retain ROF leaves no Residual FP"). Shown
 * on the map while the defender is still deciding, beside the dice: firing the weapon again or passing
 * keeps the ROF, so the choice costs nothing unless it is taken.
 */
export function RofChoice({ choices, onDecline, onFire, onKeep }: { choices: RofChoiceItem[]; onDecline(sw: PieceId): void; onFire(c: RofChoiceItem): void; onKeep: (() => void) | null }) {
  return (
    <div className="rof-choice" role="group" aria-label="Rate of Fire kept">
      {choices.map((c) => (
        <div key={c.sw} className="rof-choice-row">
          <span className="rof-choice-text">
            <b>{c.label}</b> kept ROF
          </span>
          {c.canFire && (
            <button onClick={() => onFire(c)} title={`Line the ${c.label} up for another shot at ${c.targetName} (it keeps its ROF)`}>
              Fire again
            </button>
          )}
          <button
            className="rof-choice-decline"
            onClick={() => onDecline(c.sw)}
            title={`Give up the Rate of Fire: the ${c.label} is marked as having fired and ${c.also ? residualWords(c) : `${c.residual} Residual FP`} is left${c.also ? '' : ` in ${c.targetName}`} (SK1 3.3.1${c.also ? '; ASLRB A8.24' : ''})`}
          >
            Leave {residualWords(c)} instead
          </button>
        </div>
      ))}
      {onKeep && (
        <button className="rof-choice-keep" onClick={onKeep} title="Keep the Rate of Fire: the weapon stays unmarked and may fire again this phase (P)">
          Keep ROF <span aria-hidden="true">—</span>
        </button>
      )}
    </div>
  );
}
