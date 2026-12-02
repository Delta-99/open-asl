import { describe, expect, it } from 'vitest';
import { VB_NO_ENEMY, volBreakIllegal, VOL_BREAK_DECISION } from '@asl/rules';
import { fixtureActions, fixturesFor, newGame, scenarioById } from '../src';
import { slow } from '../../../testing/slow';

/* The Morale test bed (T10) fixtures (ASLRB A10.41, A10.8, A19.12, A19.13, A19.131), built as the app builds them. */

const build = (id: string, seed = 'fixture-test') => {
  const g = newGame(scenarioById('asl-testbed-morale')!, seed);
  let s = g.state;
  for (const a of fixtureActions(g.engine, s, id)) s = g.engine.submit(s, a).state;
  return { engine: g.engine, s };
};
const unit = (s: ReturnType<typeof build>['s'], side: string, def: string, n = 1) => Object.values(s.pieces).filter((p) => p.side === side && p.defId === def).sort((a, b) => (a.id < b.id ? -1 : 1))[n - 1]!.id;

describe('T10 Morale fixtures', () => {
  it('lists them', () => {
    expect(fixturesFor('asl-testbed-morale').map((f) => f.id)).toEqual(['vol-break', 'disrupted', 'underscored', 'fanatic', 'ammo-shortage', 'ammo-lane']);
  });

  it('vol-break: the Russian Voluntary Break step offers the 4-4-7 in P5 and greys the 4-2-6 in C2 (A10.41)', () => {
    const { engine, s } = build('vol-break');
    expect(s.phase).toBe('RtPh');
    expect(engine.currentDecision(s)).toMatchObject({ kind: VOL_BREAK_DECISION, owner: 'ru' });
    const offered = engine.legalActions(s, 'ru').filter((a) => a.type === 'rout.volBreak').map((a) => a['unit']);
    expect(offered).toContain(unit(s, 'ru', 'ru.447', 3));
    expect(volBreakIllegal(engine.env(s), unit(s, 'ru', 'ru.426', 1))).toBe(VB_NO_ENEMY);
  }, slow(60_000));

  it('disrupted: a Russian unit is Disrupted in the RPh, and its Self-Rally is refused (A19.12)', () => {
    const { engine, s } = build('disrupted');
    expect(s.phase).toBe('RPh');
    const d = Object.values(s.pieces).filter((p) => p.side === 'ru' && p.loc.kind === 'hex' && p.tags['disrupted'] === true);
    expect(d.length).toBeGreaterThan(0);
    expect(engine.legalActions(s, 'ru').some((a) => a.type === 'rally.selfRally' && d.some((p) => p.id === a['unit']))).toBe(false);
  }, slow(60_000));

  it('underscored, fanatic, ammo-shortage, ammo-lane: the positions', () => {
    const u = build('underscored');
    expect(u.s.phase).toBe('PFPh');
    expect(u.engine.env(u.s).query('fire.illegal', { decl: { units: [unit(u.s, 'ru', 'ru.458', 1)], sw: [], target: 'uS6' }, mode: 'prep', side: 'ru' }, null)).toBeNull();
    const fz = build('fanatic');
    const f1 = unit(fz.s, 'ru', 'ru.458', 1);
    expect(fz.s.pieces[f1]!.tags['fanatic']).toBe(true);
    expect(fz.engine.env(fz.s).query('unit.morale', { unit: f1 }, 0)).toBe(9);
    const a = build('ammo-shortage');
    const lmg = Object.values(a.s.pieces).find((p) => p.defId === 'ge.LMG')!.id;
    expect(a.s.phase).toBe('PFPh');
    expect(a.engine.env(a.s).query('sw.breakdown', { sw: lmg, user: unit(a.s, 'ge', 'ge.467', 3) }, null)).toBe(11);
    const l = build('ammo-lane');
    expect(l.s.phase).toBe('MPh');
  }, slow(120_000));
});
