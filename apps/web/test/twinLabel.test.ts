import { describe, expect, it } from 'vitest';
import type { Piece } from '@asl/engine';
import { twinLabel } from '../src/game/twins';

/** Units of one hex for the wheel: `name` as the wheel labels it, `sw` the weapons each holds. */
const unit = (id: string, name: string, sw: string[] = [], side = 'am') => ({ piece: { id, side, defId: name, loc: { kind: 'hex', hex: 'wU5' }, tags: {} } as unknown as Piece, name, sw });

function labels(units: ReturnType<typeof unit>[]): string[] {
  const peers = units.map((u) => u.piece);
  const of = (p: Piece) => units.find((u) => u.piece.id === p.id)!;
  return peers.map((p) => twinLabel(p, peers, (q) => of(q).name, (q) => of(q).sw));
}

describe('wheel names of same-named units in one hex (Voluntary Break, Rout, Rally)', () => {
  it('a unit with no twin keeps its plain name', () => {
    expect(labels([unit('a', '4-2-6', ['LMG']), unit('b', '4-4-7')])).toEqual(['4-2-6', '4-4-7']);
  });

  it('twins are told apart by the support weapon each holds', () => {
    expect(labels([unit('a', '4-2-6', ['LMG']), unit('b', '4-2-6')])).toEqual(['4-2-6 with LMG', '4-2-6, no SW']);
  });

  it('twins holding the same weapons are told apart by their place in the stack', () => {
    expect(labels([unit('a', '3-4-6'), unit('b', '3-4-6'), unit('c', '3-4-6', ['MMG'])])).toEqual(['3-4-6 (1st)', '3-4-6 (2nd)', '3-4-6 with MMG']);
  });

  it('an enemy unit of the same name is no twin', () => {
    expect(labels([unit('a', '4-2-6'), unit('b', '4-2-6', [], 'ge')])).toEqual(['4-2-6', '4-2-6']);
  });
});
