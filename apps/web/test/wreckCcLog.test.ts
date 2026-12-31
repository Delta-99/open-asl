import { describe, expect, it } from 'vitest';
import { aslCoreModules } from '../../../packages/rules/src/asl';
import { sk2CoreModules } from '../../../packages/rules/src/sk2';
import { sk3CoreModules } from '../../../packages/rules/src/sk3';
import { RU_VS_GE, act, makeEngine } from '../../../packages/rules/test/fixtures';
import { describeEvents, phaseSections } from '../src/game/describe';
import { wreckCcEntries } from '../src/game/wreckCcUi';

/*
 * A CC attack on a wreck (ASLRB D10.1): the wheel entry on the wreck's hex declares it for the CCPh (ticked while declared,
 * chosen again to cancel); the log names the attack as one on the wreck, CE and Abandoned with no PAATC or Ambush, its DRM in
 * the notes, a kill read as what it does to a wreck; a declaration that can no longer be made lapses with its reason.
 */
const bed = (dice: number[] = []) =>
  makeEngine({
    scenario: { ...RU_VS_GE, firstSide: 'ge' },
    extra: [...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules],
    startPhase: 'APh',
    dice: [...dice, ...Array(100).fill(4)],
    pieces: [
      { id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'yM6', tags: { vca: 0, ca: 0, wreck: true } },
      { id: 'sq', def: 'ge.467', side: 'ge', hex: 'yM6' },
      { id: 'far', def: 'ru.447', side: 'ru', hex: 'yA1' },
    ],
  });

describe('CC vs a wreck: the wheel entry and the log', () => {
  it('the wheel on the wreck\'s hex declares it for the CCPh; ticked once declared, its hint says how to call it off', () => {
    const { engine, state } = bed();
    const [e] = wreckCcEntries(engine.env(state), 'ge', 'yM6');
    expect(e).toMatchObject({ label: 'Close Combat vs the wreck of T-34 M43 in the CCPh: 4¹-6-7', active: false, action: { type: 'cc.wreckPre', attackers: ['sq'], wreck: 'w' } });
    expect(e!.disabled).toBeUndefined();
    expect(wreckCcEntries(engine.env(state), 'ge', 'yA1')).toEqual([]);
    const s = act(engine, state, e!.action as never).state;
    const [on] = wreckCcEntries(engine.env(s), 'ge', 'yM6');
    expect(on).toMatchObject({ active: true });
    expect(on!.hint).toMatch(/call it off/);
  });

  it('reads the attack as one on the wreck, with its D10.1 DRM in the notes', () => {
    const { engine, state } = bed([3, 3]);
    const s = act(engine, state, { type: 'cc.wreckPre', attackers: ['sq'], wreck: 'w' } as never).state;
    const r = act(engine, s, { type: 'endPhase' });
    const e = r.events.find((x) => x.type === 'sk3.cc.vsVehicle')!;
    const [line] = describeEvents(engine.env(r.state), [{ seq: 1, type: e.type, payload: e.payload }] as never);
    expect(line!.text).toMatch(/vs the wreck of .*T-34.*CE and Abandoned, no PAATC or Ambush; ASLRB D10\.1\): CCV 5, DR .* -3 → a kill, which burns it only at a Final DR of at most half the CCV/);
    expect(line!.detail).toContain('-1 vs a wreck, considered CE (ASLRB D10.1)');
  });

  it('the "?" gained at the end of the Player Turn (A12.122) is its own log entry, not a result of the CC line before it', () => {
    const { engine, state } = bed([3, 3]);
    const s = act(engine, state, { type: 'cc.wreckPre', attackers: ['sq'], wreck: 'w' } as never).state;
    const r = act(engine, s, { type: 'endPhase' });
    const cc = r.events.find((x) => x.type === 'sk3.cc.vsVehicle')!;
    const lines = describeEvents(engine.env(r.state), [
      { seq: 1, type: cc.type, payload: cc.payload },
      { seq: 2, type: 'sk4.concealment.gained', payload: { units: ['sq'], hex: 'yM6', side: 'ge', reason: 'endOfTurn' } },
    ] as never);
    const [sec] = phaseSections(lines);
    expect(sec!.lines.map((l) => !!l.opens)).toEqual([true, true]);
    expect(sec!.lines[1]!.text).toMatch(/^\? /);
  });

  it('a lapsed declaration reads with its reason', () => {
    const { engine, state } = bed();
    const [line] = describeEvents(engine.env(state), [{ seq: 1, type: 'asl.wreckCc.lapsed', payload: { side: 'ge', attackers: ['sq'], wreck: 'w', reason: 'Only a non-burning wreck may be attacked in Close Combat (ASLRB D10.1)' } }] as never);
    expect(line!.text).toMatch(/CC: .*4¹-6-7 vs the wreck of .*T-34 M43 lapses: Only a non-burning wreck/);
  });
});
