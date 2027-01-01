import { describe, expect, it } from 'vitest';
import { applyBalance, scenarioById } from '@asl/content';
import { trayGroupLabel } from '../src/game/trayGroupLabel';

/*
 * The set-up tray heads each group with the card's name for it. A unit the balance adds "to any group" (card A's Hero)
 * is a force of its own made from the groups' ids: its heading says it joins any group, never that id.
 */
describe('set-up tray group headings', () => {
  it('names a card group by its card name, and a unit added to any group as such', () => {
    const a = applyBalance(scenarioById('asl-classic-a')!, ['ge']);
    const hero = a.forces.findIndex((f) => !!f.joinsAnyOf);
    expect(hero).toBeGreaterThanOrEqual(0);
    expect(trayGroupLabel(a.forces[hero]!, hero)).toBe('Joins any one group');
    expect(trayGroupLabel(a.forces[0]!, 0)).toBe(a.forces[0]!.group);
    expect(trayGroupLabel({ ...a.forces[0]!, group: undefined, id: undefined }, 2)).toBe('Group 3');
  });
});
