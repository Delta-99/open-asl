import { describe, expect, it } from 'vitest';
import { gunIdents, pieceLabel, redactState } from '@asl/rules';
import { fixtureActions, newGame, scenarioById } from '../src';

/*
 * The letters telling a side's Guns and vehicles apart are the same in both seats' views and do not move when a hidden
 * Gun is revealed: the other side's view leaves a HIP Gun out (SK4 6.4; ASLRB A12.3), and the letters are dealt over the
 * scenario's OB, which the card shows both sides.
 */
describe('Gun and vehicle identity letters', () => {
  it('the Russian armour reads the same letters in both views while the 45mm AT Gun is hidden', () => {
    const { engine, state: start } = newGame(scenarioById('asl-testbed-motion')!, 'gun-idents');
    let s = start;
    for (const a of fixtureActions(engine, s, 'motion-russian')) s = engine.submit(s, a).state;
    const gun = Object.values(s.pieces).find((p) => p.defId === 'ru.AT45L')!;
    const theirs = redactState(engine, s, 'ge');
    // The Gun is hidden from the Germans (otherwise this test shows nothing).
    expect(theirs.pieces[gun.id]).toBeUndefined();
    const mine = gunIdents(s, engine.env(s));
    const seen = gunIdents(theirs, engine.env(theirs));
    const armour = Object.values(s.pieces).filter((p) => p.side === 'ru' && theirs.pieces[p.id] && mine.has(p.id));
    expect(armour.length).toBeGreaterThan(3);
    for (const p of armour) expect([p.defId, seen.get(p.id)]).toEqual([p.defId, mine.get(p.id)]);
    // And so do the labels the log prints.
    for (const p of armour) expect(pieceLabel(engine.env(theirs), theirs.pieces[p.id]!)).toBe(pieceLabel(engine.env(s), p));
  });
});
