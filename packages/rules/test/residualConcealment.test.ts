import { describe, expect, it } from 'vitest';
import type { LoggedEvent } from '@asl/engine';
import {
  CZ_DEF,
  CZ_DEF_ID,
  aslConcealmentModules,
  aslCoreModules,
  concealmentModule,
  redactState,
  sk2CoreModules,
  sk3CoreModules,
} from '../src';
import { RU_VS_GE, act, fixtureIft, makeEngine } from './fixtures';

function enter(opts: { fullAsl?: boolean; mixed?: boolean; fp?: number; dice?: number[]; assault?: boolean; open?: boolean; unseen?: boolean } = {}) {
  const { engine, state } = makeEngine({
    scenario: { ...RU_VS_GE, ssr: [{ module: 'concealment', params: {}, text: 'SK4 8.3' }] },
    extra: [
      ...sk2CoreModules,
      ...sk3CoreModules,
      ...(opts.fullAsl ? [...aslCoreModules, ...aslConcealmentModules] : [concealmentModule]),
    ],
    startPhase: 'MPh',
    terrain: { yK5: { terrain: 'woods' }, ...(!opts.open ? { yK6: { terrain: 'woods' } } : {}), ...(opts.unseen ? { yK7: { terrain: 'woods' } } : {}) },
    hexMarkers: { yK6: { residualFp: opts.fp ?? 4 } },
    counters: { [CZ_DEF_ID]: CZ_DEF },
    pieces: [
      { id: 'squad', def: 'ru.447', side: 'ru', hex: 'yK5', tags: { concealed: true } },
      { id: 'leader', def: 'ru.L92', side: 'ru', hex: 'yK5', tags: { concealed: !opts.mixed } },
      { id: 'enemy', def: 'ge.467', side: 'ge', hex: 'yK8' },
    ],
    // Real IFT entries used here: Final DR 6 is NMC on 4 FP, PTC on 2 FP.
    tables: {
      ift: (column, dr) => (column === 4 && dr === 6 ? { kind: 'NMC' } : fixtureIft(column, dr)),
    },
    dice: opts.dice ?? [4, 1, 5, 5, 5, 5, ...Array(30).fill(6)],
  });
  const before = act(engine, state, {
    type: 'move.start',
    units: ['squad', 'leader'],
    assault: opts.assault ?? true,
  }).state;
  return { engine, before, ...act(engine, before, { type: 'move.step', to: 'yK6' }) };
}

const payloads = (t: ReturnType<typeof enter>, type: string) =>
  t.events.filter((e) => e.type === type).map((e) => e.payload);

describe('Residual FP against concealed movers (#371; SK4 8.3.2, ASLRB A12.13)', () => {
  it.each([
    { assault: false, open: true, dice: [2, 4], reason: 'moved', drm: -2 },
    { assault: true, open: true, dice: [2, 3], reason: 'open', drm: -1 },
    { assault: false, open: false, dice: [2, 2], reason: 'moved', drm: 0 },
  ])('loses concealment before residual fire: assault=$assault, open=$open (#379)', ({ assault, open, dice, reason, drm }) => {
    const t = enter({ assault, open, fp: 2, dice: [...dice, ...Array(30).fill(3)] });
    const attackIndex = t.events.findIndex(e => e.type === 'sk1.fire.attack');
    const lossIndex = t.events.findIndex(e => e.type === 'sk4.concealment.lost');
    expect(lossIndex).toBeGreaterThanOrEqual(0);
    expect(lossIndex).toBeLessThan(attackIndex);
    expect(t.events[lossIndex]!.payload).toMatchObject({ reason });
    expect(payloads(t, 'sk1.fire.attack')[0]).toMatchObject({ fp: 2, column: 2, drm });
    expect(payloads(t, 'sk1.fire.attack')[0]).not.toHaveProperty('area');
    expect(payloads(t, 'sk1.fire.result')).toEqual(expect.arrayContaining(['squad', 'leader'].map(unit => ({ unit, result: { kind: 'MC', n: 1 }, finalDr: 4 }))));
    expect(payloads(t, 'sk1.check')).toEqual(expect.arrayContaining(['squad', 'leader'].map(unit => expect.objectContaining({ unit, kind: 'MC' }))));
  });

  it('retains concealment when ordinary movement is outside enemy LOS', () => {
    const t = enter({ assault: false, unseen: true, dice: [6, 6] });
    expect(payloads(t, 'sk4.concealment.lost')).toHaveLength(0);
    expect(payloads(t, 'sk1.fire.attack')[0]).toMatchObject({ area: { fp: 2, column: 2 } });
    expect(t.state.pieces['squad']!.tags['concealed']).toBe(true);
  });

  it('halves the residual counter, resolves the PTC for both concealed movers and records the Area Fire column', () => {
    const t = enter();
    expect(payloads(t, 'sk1.fire.attack')).toEqual([
      expect.objectContaining({
        fp: 4,
        column: 4,
        dr: [4, 1],
        drm: 1,
        area: { targets: ['leader', 'squad'], fp: 2, column: 2, fpExplain: expect.any(Array) },
      }),
    ]);
    expect(payloads(t, 'sk1.fire.result')).toEqual(
      expect.arrayContaining(
        ['squad', 'leader'].map((unit) => ({ unit, result: { kind: 'PTC' }, finalDr: 6 })),
      ),
    );
    expect(payloads(t, 'sk1.check')).toEqual(
      expect.arrayContaining(
        ['squad', 'leader'].map((unit) =>
          expect.objectContaining({ unit, kind: 'PTC', outcome: 'pinned' }),
        ),
      ),
    );
    for (const id of ['squad', 'leader']) {
      expect(t.state.pieces[id]!.tags['pinned']).toBe(true);
      expect(t.state.pieces[id]!.tags['concealed']).toBeUndefined();
    }
  });

  it('uses the same attack DR at full FP for a known mover and half FP for a concealed mover', () => {
    const t = enter({ mixed: true, dice: [4, 1, ...Array(30).fill(3)] });
    expect(payloads(t, 'sk1.fire.result')).toEqual([
      { unit: 'leader', result: { kind: 'NMC' }, finalDr: 6 },
      { unit: 'squad', result: { kind: 'PTC' }, finalDr: 6 },
    ]);
    expect(payloads(t, 'sk1.check')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ unit: 'leader', kind: 'MC' }),
        expect.objectContaining({ unit: 'squad', kind: 'PTC' }),
      ]),
    );
  });

  it('also applies morale checks from a stronger residual attack', () => {
    const t = enter({ fp: 8 });
    expect(payloads(t, 'sk1.fire.result')).toHaveLength(2);
    expect(payloads(t, 'sk1.check')).toEqual(
      expect.arrayContaining(
        ['squad', 'leader'].map((unit) => expect.objectContaining({ unit, kind: 'MC' })),
      ),
    );
  });

  it('keeps full ASL residual at full strength against concealed units (A12.13 EXC)', () => {
    const t = enter({ fullAsl: true });
    expect(payloads(t, 'sk1.fire.attack')[0]).not.toHaveProperty('area');
    expect(payloads(t, 'sk1.fire.result')).toEqual(
      expect.arrayContaining(
        ['squad', 'leader'].map((unit) => ({ unit, result: { kind: 'NMC' }, finalDr: 6 })),
      ),
    );
    expect(payloads(t, 'sk1.check')).toEqual(
      expect.arrayContaining(
        ['squad', 'leader'].map((unit) => expect.objectContaining({ unit, kind: 'MC' })),
      ),
    );
  });

  it('halves 1 FP below the first IFT column without rolling checks', () => {
    const t = enter({ fp: 1 });
    expect(payloads(t, 'sk1.fire.attack')[0]).toMatchObject({ area: { fp: 0.5, column: null } });
    expect(payloads(t, 'sk1.fire.result')).toHaveLength(0);
    expect(payloads(t, 'sk1.check')).toHaveLength(0);
    expect(t.state.pieces['squad']!.tags['concealed']).toBe(true);
  });

  it('records a no-effect attack without exposing the concealed movers in the opponent log', () => {
    const t = enter({ dice: [6, 6] });
    expect(payloads(t, 'sk1.fire.result')).toEqual(
      expect.arrayContaining(
        ['squad', 'leader'].map((unit) => ({ unit, result: { kind: 'none' }, finalDr: 13 })),
      ),
    );
    expect(payloads(t, 'sk1.check')).toHaveLength(0);
    const stream = t.engine.redactTransition(
      'ge',
      (s) => redactState(t.engine, s, 'ge'),
      t.before,
      t.events.map((e, i) => ({ ...e, seq: t.before.seq + i + 1 })) as LoggedEvent[],
    );
    const attack = stream.find((e) => e.type === 'sk1.fire.attack')!;
    expect(attack.payload).toMatchObject({ area: { targets: ['?:ru:yK6'], fp: 2, column: 2 } });
    expect(JSON.stringify(attack)).not.toMatch(/"squad"|"leader"/);
  });
});
