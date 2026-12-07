import { describe, expect, it } from 'vitest';
import type { Action, Decision, LoggedEvent } from '@asl/engine';
import { MOPUP_GUARD_DECISION, SEARCH_HEXES_DECISION } from '@asl/rules';
import { bed, cz, play, settle, why } from '../../../packages/rules/test/asl/searchBed';
import { describeEvents } from '../src/game/describe';
import { guardHandles, leaveOutStep, mopUpEntry, mopUpWith, searchEntry, searchedThisPhase, toggleLeaveOut } from '../src/game/searchEntries';

/* The wheel entries, map handles, outlines and log lines of Searching and Mopping Up (ASLRB A12.152-A12.154, A20.23). */
const G = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uQ4' };

describe('Search on the wheel and on the map (A12.152)', () => {
  it('"Search… · 1 MF" on the moving stack: its hint names the drm and what the dr means; greyed with the engine\'s reason', () => {
    const { engine, state } = bed([G, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uA1' }]);
    const s = play(engine, state, { type: 'move.start', units: ['g1'] }).state;
    const e = searchEntry(engine.env(s), why(engine, s, { type: 'move.search' }))!;
    expect(e.label).toBe('Search… · 1 MF');
    expect(e.disabled).toBeNull();
    expect(e.hint).toMatch(/drm -1 \(-1 HS equivalents beyond one\)/);
    expect(e.hint).toMatch(/number of the 6 Accessible hexes you choose NOT to search; Q4 itself is always searched/);
    const am = play(engine, state, { type: 'move.start', units: ['g1'], assault: true }).state;
    const g = searchEntry(engine.env(am), why(engine, am, { type: 'move.search' }))!;
    expect(g.disabled).toMatch(/Assault Movement: no Search \(ASLRB A12.152\)/);
    expect(g.hint).toBe(g.disabled);
  });

  it('after the dr: every Accessible hex ringed, the own hex locked in; a click toggles; the handle confirms at exactly the Final dr', () => {
    const { engine, state } = bed([G], { dice: [4] });
    let s = play(engine, state, { type: 'move.start', units: ['g1'] }).state;
    s = play(engine, s, { type: 'move.search' }).state;
    const d = engine.currentDecision(s)! as Decision;
    expect(d.kind).toBe(SEARCH_HEXES_DECISION);
    let left: string[] = [];
    let step = leaveOutStep(d, left);
    expect(step.rings.map((r) => [r.hex, r.state])).toEqual([
      ['uQ4', 'own'],
      ['uP3', 'searched'],
      ['uP4', 'searched'],
      ['uQ3', 'searched'],
      ['uQ5', 'searched'],
      ['uR3', 'searched'],
      ['uR4', 'searched'],
    ]);
    expect(step.title).toBe('Search dr 4 · leave out 3 · chosen 0/3');
    expect(step.confirm.enabled).toBe(false);
    for (const h of ['uQ4', 'uR3', 'uR4', 'uQ5', 'uQ3']) left = toggleLeaveOut(d, left, h);
    // The own hex never toggles; a full set takes no more.
    expect(left).toEqual(['uR3', 'uR4', 'uQ5']);
    left = toggleLeaveOut(d, left, 'uR4');
    expect(left).toEqual(['uR3', 'uQ5']);
    left = toggleLeaveOut(d, left, 'uR4');
    step = leaveOutStep(d, left);
    expect(step.confirm).toEqual({ enabled: true, label: '✓ Search 4 hexes', leaveOut: ['uQ5', 'uR3', 'uR4'] });
    expect(why(engine, s, { type: 'search.hexes', leaveOut: step.confirm.leaveOut })).toBeNull();
  });

  it('the hexes searched this phase keep an outline and a chip of what they showed; a new phase clears them', () => {
    const log = [
      { seq: 1, type: 'turn.phaseStarted', payload: { phase: 'MPh', turn: 2, attacker: 'ge' } },
      { seq: 2, type: 'asl.search.hexes', payload: { loc: 'uQ4', side: 'ge', searched: ['uQ4', 'uP3', 'uP4', 'uQ5'], leftOut: ['uQ3', 'uR3', 'uR4'] } },
      { seq: 3, type: 'asl.search.found', payload: { hex: 'uQ4', side: 'ru', dummies: 0, units: [], hidden: [], forts: [], fortified: [] } },
      { seq: 4, type: 'asl.search.found', payload: { hex: 'uP3', side: 'ru', dummies: 0, units: [{ def: 'ru.L91', loc: 'uP3' }], hidden: [{ def: 'ru.458', loc: 'uP3' }], forts: [], fortified: [] } },
      { seq: 5, type: 'asl.search.found', payload: { hex: 'uP4', side: 'ru', dummies: 2, units: [], hidden: [], forts: [], fortified: [] } },
      { seq: 6, type: 'asl.search.found', payload: { hex: 'uQ5', side: 'ru', dummies: 0, units: [], hidden: [], forts: [], fortified: [], mines: 'presence' } },
    ] as LoggedEvent[];
    const name = (d: string) => ({ 'ru.L91': '9-1', 'ru.458': '4-5-8' })[d] ?? d;
    expect(searchedThisPhase(log, name)).toEqual([
      { hex: 'uQ4', chip: 'NOTHING FOUND' },
      { hex: 'uP3', chip: '9-1, 4-5-8 SHOWN' },
      { hex: 'uP4', chip: 'DUMMIES REMOVED' },
      { hex: 'uQ5', chip: 'MINEFIELD' },
    ]);
    expect(searchedThisPhase([...log, { seq: 7, type: 'turn.phaseStarted', payload: { phase: 'DFPh' } } as LoggedEvent], name)).toEqual([]);
  });
});

describe('Mop Up on the wheel and on the map (A12.153, A20.23)', () => {
  const MG = { id: 'g1', def: 'ge.467', side: 'ge', hex: 'uI3' };
  const check = (engine: ReturnType<typeof bed>['engine'], s: ReturnType<typeof bed>['state']) => (units: string[]) => why(engine, s, { type: 'mopUp.declare', units });

  it('"Mop Up I3–I5 · TI" on a MMC in the building, its hint the Locations not Controlled and their ranges; greyed with the reason', () => {
    const { engine, state } = bed([MG, cz('d1', 'ru', 'uI5'), cz('d2', 'ru', 'uI5')], { phase: 'PFPh' });
    const e = mopUpEntry(engine.env(state), state.pieces['g1']!, 'ge', check(engine, state))!;
    expect(e.label).toBe('Mop Up I3–I5 · TI');
    expect(e.disabled).toBeNull();
    expect(e.hint).toMatch(/Not Controlled: I4 1, I5 2 \(each within 2 hexes\)/);
    const barred = bed([MG, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uI5', level: 1 }], { phase: 'PFPh' });
    const b = mopUpEntry(barred.engine.env(barred.state), barred.state.pieces['g1']!, 'ge', check(barred.engine, barred.state))!;
    expect(b.disabled).toMatch(/A Known unbroken enemy unit is in the building/);
  });

  it('"Mop Up with…" where one unit cannot reach: the other MMC light up, a click adds one, the reach is drawn, the handle confirms', () => {
    const { engine, state } = bed([{ id: 'a', def: 'ge.467', side: 'ge', hex: 'uK1' }, { id: 'd', def: 'ge.467', side: 'ge', hex: 'uK5' }], { phase: 'PFPh' });
    const e = mopUpEntry(engine.env(state), state.pieces['a']!, 'ge', check(engine, state))!;
    expect(e).toMatchObject({ label: 'Mop Up with…', withMore: true, disabled: null });
    const one = mopUpWith(engine.env(state), 'ge', ['a'], check(engine, state));
    expect(one.candidates.map((p) => p.id)).toEqual(['d']);
    expect(one.uncovered).toEqual(['uK4']);
    expect(one.ok).toMatch(/Mop Up with another unit/);
    const two = mopUpWith(engine.env(state), 'ge', ['a', 'd'], check(engine, state));
    expect(two.uncovered).toEqual([]);
    expect(two.ok).toBeNull();
  });

  it('a "Guard" handle on each eligible unit in the building, the most room first', () => {
    const { engine, state } = bed([MG, { id: 'g2', def: 'ge.467', side: 'ge', hex: 'uI4' }, { id: 'b1', def: 'ru.447', side: 'ru', hex: 'uI5', level: 1, tags: { broken: true } }], { phase: 'PFPh', dice: [6] });
    let s = play(engine, state, { type: 'mopUp.declare', units: ['g1'] }).state;
    s = settle(engine, s, MOPUP_GUARD_DECISION).state;
    const d = engine.currentDecision(s)! as Decision;
    const hs = guardHandles(engine.env(s), d);
    expect(hs.map((h) => [h.unit, h.hex, h.surrendering])).toEqual([
      ['g2', 'uI4', 'b1'],
      ['g1', 'uI3', 'b1'],
    ]);
    expect(hs[0]!.hint).toMatch(/Most Guard room left/);
  });
});

describe('the log (A12.11, A12.152-A12.154)', () => {
  it('describes the Dummies removed, a momentary showing, the Search, what each hex showed, the Casualty dr, Mopping Up and its surrender', () => {
    const { engine, state } = bed([G, { id: 'g9', def: 'ge.467', side: 'ge', hex: 'uI3' }, { id: 'r1', def: 'ru.447', side: 'ru', hex: 'uA1' }]);
    const env = engine.env(state);
    const lines = describeEvents(env, [
      { seq: 1, type: 'asl.cz.dummyRemoved', payload: { loc: 'uP4', side: 'ru', reason: 'searched', n: 2 } },
      { seq: 2, type: 'asl.cz.dummyRemoved', payload: { loc: 'uP4', side: 'ru', reason: 'lone' } },
      { seq: 3, type: 'asl.cz.shown', payload: { loc: 'uP3', side: 'ru', def: 'ru.447', reason: 'strip' } },
      { seq: 4, type: 'asl.search', payload: { side: 'ge', loc: 'uQ4', dr: 4, drm: -1, final: 3, parts: ['-1 HS equivalents beyond one'], units: ['g1'], hexes: ['uP3', 'uP4', 'uQ3', 'uQ5', 'uR3', 'uR4'], leaveOut: 3 } },
      { seq: 5, type: 'asl.search.hexes', payload: { loc: 'uQ4', side: 'ge', searched: ['uQ4', 'uP3', 'uP4', 'uQ5'], leftOut: ['uQ3', 'uR3', 'uR4'] } },
      { seq: 6, type: 'asl.search.found', payload: { hex: 'uP3', side: 'ru', dummies: 0, units: [{ def: 'ru.447', loc: 'uP3' }], hidden: [{ def: 'ru.447', loc: 'uP3:1' }], forts: [], fortified: ['uP3'], mines: 'presence' } },
      { seq: 7, type: 'asl.search.found', payload: { hex: 'uQ5', side: 'ru', dummies: 0, units: [], hidden: [], forts: [], fortified: [] } },
      { seq: 8, type: 'asl.search.casualty', payload: { side: 'ru', by: 'mopUp', loc: 'uI3', dr: 4, hit: false, victims: [] } },
      { seq: 9, type: 'asl.mopUp', payload: { side: 'ge', building: 'u-B11', units: ['g9'] } },
      { seq: 10, type: 'asl.mopUp.result', payload: { side: 'ge', building: 'u-B11', secured: true, placed: [], dummies: 2, fortified: [], surrender: ['r1'] } },
      { seq: 11, type: 'asl.prisoners.captured', payload: { unit: 'r1', guard: 'g9', from: 'ru.447', to: 'x.unarmed', how: 'surrender', why: 'mopUp', at: 'uI4', tags: {} } },
    ] as never).map((l) => l.text);
    expect(lines.some((t) => /P4: 2 Dummy "\?" \(a Dummy stack\) removed: in a Location successfully Searched \(ASLRB A12.152, Case A\/F\)/.test(t))).toBe(true);
    expect(lines.some((t) => /lone/.test(t))).toBe(false);
    expect(lines.some((t) => /A "\?" in P3 shows a .*4-4-7 and keeps its "\?" \(to strip an enemy "\?"/.test(t))).toBe(true);
    expect(lines.some((t) => /Searches \(1 MF\): Search dr 4, drm -1 \(-1 HS equivalents beyond one\), Final 3: 3 hexes left out; TI/.test(t))).toBe(true);
    expect(lines.some((t) => /Searched: Q4 P3 P4 Q5; left out: Q3 R3 R4/.test(t))).toBe(true);
    expect(lines.some((t) => /P3: .*4-4-7 loses "\?" \(Case A\/F\)/.test(t) && /hidden .*4-4-7 on level 1 placed beneath a "\?" and revealed/.test(t) && /Fortified Location/.test(t) && /presence, strength unknown/.test(t))).toBe(true);
    expect(lines.some((t) => /Q5: nothing found/.test(t))).toBe(true);
    expect(lines.some((t) => /Mopping Up Casualty dr 4 \(its drm not shown: it did not decide\): no effect/.test(t))).toBe(true);
    expect(lines.some((t) => /Mops Up I3–I5: TI/.test(t))).toBe(true);
    expect(lines.some((t) => /secured: German Control of the building/.test(t))).toBe(true);
    expect(lines.some((t) => /surrenders to .* Mopping Up, A12.153, A20.23/.test(t))).toBe(true);
    void (null as unknown as Action);
  });
});
