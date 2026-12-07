import { useState } from 'react';
import type { FireDeclaration, MgCa } from '@asl/rules';
import { Modal } from '../ui/Modal';
import type { FieldOfFireChoice } from './mgRules';

/** The declaration stays unsubmitted until every ambiguous MG arc is explicitly selected. */
export function FieldOfFireDialog({ decl, choices, name, hexName, onFire, onCancel }: {
  decl: FireDeclaration;
  choices: FieldOfFireChoice[];
  name: (id: string) => string;
  hexName: (hex: string) => string;
  onFire: (decl: FireDeclaration) => void;
  onCancel: () => void;
}) {
  const [selected, setSelected] = useState<Record<string, MgCa>>({});
  const ready = choices.every((c) => c.arcs.some((a) => a.value === selected[c.weapon]));
  return <Modal title="Choose Field of Fire" kicker="Before rolling · A9.21" onClose={onCancel}>
    <p>The target lies in more than one Covered Arc. Choose the arc each weapon will keep for later shots this phase.</p>
    {choices.map((c) => <fieldset className="field-of-fire-options" key={c.weapon}>
      <legend>{name(c.weapon)} in {hexName(c.from)}</legend>
      {c.arcs.map((a) => <label className="check" key={a.value}>
        <input type="radio" name={`mg-ca-${c.weapon}`} checked={selected[c.weapon] === a.value}
          onChange={() => setSelected({ ...selected, [c.weapon]: a.value })} />
        Arc through {a.hexes.map(hexName).join(' and ')} (including both boundary hexrows)
      </label>)}
    </fieldset>)}
    <div className="row">
      <button className="primary" disabled={!ready} onClick={() => onFire({ ...decl, mgCa: { ...decl.mgCa, ...selected } })}>Fire</button>
      <button className="ghost" onClick={onCancel}>Cancel shot</button>
    </div>
  </Modal>;
}
