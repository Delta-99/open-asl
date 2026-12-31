import { describe, expect, it } from 'vitest';
import type { GameState } from '@asl/engine';
import { fireEntryIds } from '../src/game/fireSelection';

/*
 * A Fire Group across Locations (A7.5) taking in a Carrier B's BATR, which "may be used as part of a FG" with its 1 FP against
 * Personnel (C13.24), and its AAMG (D6.64): a stack's "Fire" entry declares what the selection's preview counts, not only the
 * firers in its own hex.
 */
describe('a stack\'s Fire entry keeps the selection\'s firers in other hexes (A7.5, C13.24, D6.64)', () => {
  // A 4-5-8 with its LMG in one hex, the Carrier B with its AAMG beside it, a German squad.
  const piece = (id: string, defId: string, side: string, loc: object) => ({ id, defId, side, loc, tags: {} });
  const state = {
    pieces: {
      sq: piece('sq', 'br.458', 'br', { kind: 'hex', hex: 'xDD2' }),
      lmg: piece('lmg', 'br.LMG', 'br', { kind: 'held', by: 'sq' }),
      carrb: piece('carrb', 'br.carrb', 'br', { kind: 'hex', hex: 'xDD1' }),
      aamg: piece('aamg', 'br.carrb.aamg', 'br', { kind: 'held', by: 'carrb' }),
      g: piece('g', 'ge.467', 'ge', { kind: 'hex', hex: 'wX8' }),
    },
  } as unknown as GameState;
  const [sq, lmg, carrier, aamg, ge] = [{ id: 'sq' }, 'lmg', { id: 'carrb' }, 'aamg', { id: 'g' }] as const;
  const own = [sq.id, lmg];

  it('the selection spans the squad\'s stack and the Carrier: Fire on the squad\'s stack declares both', () => {
    expect(fireEntryIds(state, own, own, [sq.id, lmg, carrier.id, aamg], 'br')).toEqual([sq.id, lmg, carrier.id, aamg]);
  });

  it('a selection with nothing in this stack is not carried over: the stack fires alone', () => {
    expect(fireEntryIds(state, own, own, [carrier.id, aamg], 'br')).toEqual(own);
  });

  it('units ticked out of the stack stay out; an enemy piece never comes along', () => {
    expect(fireEntryIds(state, [sq.id], own, [sq.id, carrier.id, ge.id], 'br')).toEqual([sq.id, carrier.id]);
  });
});
