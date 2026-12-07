import { describe, expect, it } from 'vitest';
import { RU_VS_GE, act, makeEngine } from './fixtures';

/**
 * Leader Loss checks during Defensive First Fire (SK1 3.2.1; ASLRB A10.2): a leader broken or eliminated by First Fire
 * at a moving stack causes a LLTC/LLMC only in the units moving with him, not in the units already in that Location
 * (A10.2 "does not cause other units in the same Location to take a LLMC/LLTC unless they were moving with him"),
 * just as the attack itself affects only units moving together (SK1 3.2).
 */
describe('Leader Loss checks during Defensive First Fire', () => {
  // A Russian 8-1 and a 4-4-7 move from I4 into the stone building J3, where a 2-3-7 half-squad already is; a German
  // 4-6-7 in K5 First Fires at them.
  const setup = (dice: number[]) =>
    makeEngine({
      board: 'z',
      terrain: { zJ3: { terrain: 'building-stone' }, zK5: { terrain: 'building-stone' } },
      scenario: RU_VS_GE,
      startPhase: 'MPh',
      dice,
      pieces: [
        { id: 'rL', def: 'ru.L81', side: 'ru', hex: 'zI4' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zI4' },
        { id: 'rHS', def: 'ru.237', side: 'ru', hex: 'zJ3' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
  const checks = (events: { type: string; payload: unknown }[]) =>
    events.filter((e) => e.type === 'sk1.check').map((e) => e.payload as { unit: string; reason?: string });

  it('a leader broken by First Fire: the squad moving with him takes the LLTC, the half-squad already there does not', () => {
    // Attack DR 1+1 (+2: TEM +3, FFNAM -1) → 4 on the 4 column: 1MC. The 8-1 rolls 6+5 and breaks; the 4-4-7 passes
    // with 1+2; its LLTC 1+1 (+1 for the 8-1's -1 reversed) passes.
    const { engine, state } = setup([1, 1, 6, 5, 1, 2, 1, 1]);
    let s = act(engine, state, { type: 'move.start', units: ['rL', 'r1'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    const t = act(engine, s, { type: 'defFire', decl: { units: ['g1'], sw: [], target: 'zJ3' } });
    expect(t.state.pieces['rL']!.tags['broken']).toBe(true);
    const cs = checks(t.events);
    expect(cs.filter((c) => c.reason === 'LLTC').map((c) => c.unit)).toEqual(['r1']);
    expect(cs.some((c) => c.unit === 'rHS')).toBe(false);
    expect(t.state.pieces['rHS']!.tags['pinned']).toBeUndefined();
    expect(t.state.ext['sk1.leaderLoss']).toBeUndefined();
  });

  it('outside the MPh the attack is on the whole Location: every lower-morale unit there takes the LLTC', () => {
    // DFPh: all three in J3. Attack DR 1+1 (+3 TEM) → 5 on the 4 column. The 8-1 breaks on 6+5; both MMC pass their
    // MC and their LLTC.
    const { engine, state } = makeEngine({
      board: 'z',
      terrain: { zJ3: { terrain: 'building-stone' }, zK5: { terrain: 'building-stone' } },
      scenario: RU_VS_GE,
      startPhase: 'DFPh',
      dice: [1, 1, 6, 5, 1, 2, 1, 2, 1, 1, 1, 1],
      pieces: [
        { id: 'rL', def: 'ru.L81', side: 'ru', hex: 'zJ3' },
        { id: 'r1', def: 'ru.447', side: 'ru', hex: 'zJ3' },
        { id: 'rHS', def: 'ru.237', side: 'ru', hex: 'zJ3' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
    const t = act(engine, state, { type: 'fire', decl: { units: ['g1'], sw: [], target: 'zJ3' } });
    expect(t.state.pieces['rL']!.tags['broken']).toBe(true);
    expect(checks(t.events).filter((c) => c.reason === 'LLTC').map((c) => c.unit).sort()).toEqual(['r1', 'rHS']);
  });
});

/**
 * A leader lends his DRM to another leader only when that leader's current Morale is lower (SK1 3.2.1: "will apply his
 * leadership DRM to other units (including lower morale leaders)"; ASLRB A10.22 and its EX: a 9-2 is "no effect" to a 9-1
 * "because his Morale Level is the same").
 */
describe('a leader lends his DRM only to leaders of lower Morale (SK1 3.2.1; ASLRB A10.22)', () => {
  // A 9-2 and a second leader in the stone building J3; a German 4-6-7 in K5 Final Fires: DR 1+1 (+3 TEM) → 5 on the 4
  // column, a NMC. The 9-2 checks first (the best leader, SK1 3.2.1) and passes on 3+3.
  const setup = (second: string, dice: number[]) =>
    makeEngine({
      board: 'z',
      terrain: { zJ3: { terrain: 'building-stone' }, zK5: { terrain: 'building-stone' } },
      scenario: RU_VS_GE,
      startPhase: 'DFPh',
      dice,
      pieces: [
        { id: 'l92', def: 'ru.L92', side: 'ru', hex: 'zJ3' },
        { id: 'l2', def: second, side: 'ru', hex: 'zJ3' },
        { id: 'g1', def: 'ge.467', side: 'ge', hex: 'zK5' },
      ],
    });
  const checkOf = (events: { type: string; payload: unknown }[], unit: string) =>
    events.filter((e) => e.type === 'sk1.check').map((e) => e.payload as { unit: string; final: number; outcome: string }).find((c) => c.unit === unit)!;

  it('a 9-2 does not lend his -2 to a 9-1: the 9-1 fails on 5+5', () => {
    const { engine, state } = setup('ru.L91', [1, 1, 3, 3, 5, 5, 1, 1]);
    const t = act(engine, state, { type: 'fire', decl: { units: ['g1'], sw: [], target: 'zJ3' } });
    expect(checkOf(t.events, 'l92').outcome).toBe('passed');
    expect(checkOf(t.events, 'l2')).toMatchObject({ final: 10, outcome: 'broken' });
  });

  it('a 9-2 lends his -2 to an 8-1: the 8-1 passes on 5+4', () => {
    const { engine, state } = setup('ru.L81', [1, 1, 3, 3, 5, 4, 1, 1]);
    const t = act(engine, state, { type: 'fire', decl: { units: ['g1'], sw: [], target: 'zJ3' } });
    expect(checkOf(t.events, 'l2')).toMatchObject({ final: 7, outcome: 'passed' });
  });
});

describe('9–2 leader loss modifier (#352)', () => {
  it.each([[6, false], [7, true]])('a raw LLTC of %i is compared with morale after adding +2', (roll, pinned) => {
    const { engine, state } = makeEngine({
      board: 'z', scenario: { ...RU_VS_GE, firstSide: 'ge' }, startPhase: 'MPh',
      terrain: { zJ3: { terrain: 'building-stone' } },
      dice: [1, 1, 5, 6, 1, 2, 3, roll - 3],
      counters: {
        'ge.L92': { id: 'ge.L92', nationality: 'ge', kind: 'leader', morale: 9, brokenMorale: 9, leadership: -2, selfRally: true },
        'ge.468': { id: 'ge.468', nationality: 'ge', kind: 'squad', quality: 'E', fp: 4, range: 6, morale: 8, brokenMorale: 8, selfRally: false, assaultFire: false, elrExempt: false, reducesTo: 'ge.247', elrReplacement: 'ge.467' },
      },
      pieces: [
        { id: 'l', def: 'ge.L92', side: 'ge', hex: 'zI4' },
        { id: 's', def: 'ge.468', side: 'ge', hex: 'zI4' },
        { id: 'r', def: 'ru.447', side: 'ru', hex: 'zK5' },
      ],
    });
    let s = act(engine, state, { type: 'move.start', units: ['l', 's'] }).state;
    s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
    const t = act(engine, s, { type: 'defFire', decl: { units: ['r'], sw: [], target: 'zJ3' } });
    expect(t.events.find((e) => e.type === 'sk1.check' && (e.payload as { reason: string }).reason === 'LLTC')?.payload)
      .toMatchObject({ dr: roll, drm: 2, final: roll + 2, target: 8, outcome: pinned ? 'pinned' : 'passed' });
    expect(t.state.pieces['s']!.tags['pinned'] === true).toBe(pinned);
  });
});
