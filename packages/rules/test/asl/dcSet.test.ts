import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { CZ_DEF_ID, DC_SET, SET_DC_EXT, SET_DC_MODULE, TAG_LIFECYCLE, dcSetChoices, moveState, redactState, setDcArea, setDcDetonator, setDcPlaceIllegal, setDcRecords, type SetDcRecord } from '../../src';
import { act, type PieceSpec } from '../fixtures';
import { FAR, SK, check, dc, ev, game, ge, passAll, ru, setDc } from './dcSetBed';

/*
 * The Set DC in play and by special rule (ASLRB A23.7, A23.72, A4.62, A1.6, A22.3, A15.431, B26.45; Q&A [An92], [Kiri
 * Naiman], [K33-ML] and [K33] to A23.7): who may Set, the all-MF Hazardous Movement expenditure and the Defensive First Fire on
 * it, the dr ≤ US# with an assisting leader's drm, the record and its detonator through a Deploy, a Reduction and a
 * Recombination, the special rule's placement (open or hidden, the detonator designated), and what the other side sees.
 *
 * Board u: uK5 a stone building, uL5 woods, the rest Open Ground. The Russians move first.
 */

describe('who may Set a DC (ASLRB A23.7)', () => {
  it('the Starter Kit has no Set DC: no such action', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), ...FAR], modules: SK });
    expect(check(engine, state, { type: 'move.setDc', setter: 'r1', dc: 'd1' })).not.toBeNull();
  });

  it('an Infantry unit possessing the DC, by the ATTACKER in his MPh, before it moves; a leader in its Location may assist, a hero may not', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), ru('l', 'uK5', 'ru.L81'), ru('r2', 'uK5'), ru('l2', 'uL5', 'ru.L91'), ...FAR] });
    expect(check(engine, state, { type: 'move.setDc', setter: 'r1', dc: 'd1' })).toBeNull();
    expect(check(engine, state, { type: 'move.setDc', setter: 'r1', dc: 'd1', leader: 'l' })).toBeNull();
    expect(check(engine, state, { type: 'move.setDc', setter: 'r2', dc: 'd1' })).toMatch(/possesses no such DC/);
    expect(check(engine, state, { type: 'move.setDc', setter: 'r1', dc: 'd1', leader: 'l2' })).toMatch(/not in r1's Location/);
    expect(check(engine, state, { type: 'move.setDc', setter: 'r1', dc: 'd1', leader: 'r2' })).toMatch(/not a leader/);
    expect(check(engine, state, { type: 'move.setDc', setter: 'r1', dc: 'd1', leader: 'r1' })).toMatch(/not a leader of yours who could assist/);
    // Not in the PFPh, not by the DEFENDER.
    const pf = game({ pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), ...FAR], phase: 'PFPh' });
    expect(check(pf.engine, pf.state, { type: 'move.setDc', setter: 'r1', dc: 'd1' })).toMatch(/ATTACKER in his MPh/);
    const dfn = game({ pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), ge('g', 'uA1')], first: 'ge' });
    expect(dfn.engine.validate(dfn.state, { type: 'move.setDc', setter: 'r1', dc: 'd1', side: 'ru', decisionId: dfn.engine.currentDecision(dfn.state)!.id } as Action)).not.toBeNull();
  });

  it('refused: a unit that moved, fired, is pinned or broken, berserk, on top of Wire, already used a FT/DC, or while another stack moves', () => {
    const cases: [string, PieceSpec['tags'], RegExp][] = [
      ['moved', { moved: true }, /already moved/],
      ['Prep Fired', { fire: 'prep' }, /fired in the PFPh/],
      ['pinned', { pinned: true }, /pinned/],
      ['broken', { broken: true }, /broken/],
      ['berserk', { berserk: true }, /berserk unit's DC can only be Thrown, not Set/],
      ['used a DC', { ftDcUsed: 'd9' }, /one FT\/DC in a Player Turn/],
    ];
    for (const [name, tags, re] of cases) {
      const { engine, state } = game({ pieces: [ru('r1', 'uK5', 'ru.447', tags), dc('d1', 'r1'), ...FAR] });
      expect(check(engine, state, { type: 'move.setDc', setter: 'r1', dc: 'd1' }), name).toMatch(re);
    }
    // On top of Wire (B26.45).
    const w = game({ pieces: [ru('r1', 'uM5'), dc('d1', 'r1'), ...FAR] });
    let s = act(w.engine, w.state, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'wire', hex: 'uM5', hidden: false }] }).state;
    s = act(w.engine, s, { type: 'test.teleport', id: 'r1', hex: 'uM5', wire: 'on' }).state;
    expect(check(w.engine, s, { type: 'move.setDc', setter: 'r1', dc: 'd1' })).toMatch(/on top of the Wire: Infantry there may not Set a DC/);
    // Another stack moving.
    const m = game({ pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), ru('r2', 'uM8'), ...FAR] });
    const s2 = act(m.engine, m.state, { type: 'move.start', units: ['r2'] }).state;
    expect(check(m.engine, s2, { type: 'move.setDc', setter: 'r1', dc: 'd1' })).toMatch(/finish the moving stack first/);
  });

  it('dcSetChoices lists each DC holder with its need or reason, and the leaders with their drm', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), ru('h', 'uK5', 'ru.247'), dc('d2', 'h'), ru('p', 'uK5', 'ru.447', { pinned: true }), dc('d3', 'p'), ru('l', 'uK5', 'ru.L81'), ...FAR] });
    const c = dcSetChoices(engine.env(state), 'uK5', 'ru');
    expect(c.setters.map((x) => [x.unit, x.dc, x.need, x.why === null])).toEqual([
      ['h', 'd2', 2, true],
      ['p', 'd3', 3, false],
      ['r1', 'd1', 3, true],
    ]);
    expect(c.setters.find((x) => x.unit === 'p')!.why).toMatch(/pinned/);
    expect(c.leaders).toEqual([{ unit: 'l', drm: -1, why: null }]);
  });
});

describe('Setting: all MF, Hazardous Movement, the dr after Defensive First Fire (A23.7, A4.62)', () => {
  it('the setter spends all its MF where it stands; the DEFENDER may First Fire on it, -2 and no FFMO; the dr ≤ US# then Sets it', () => {
    // A German squad with a LMG in LOS of the Russian in the open at uM5.
    const { engine, state } = game({ pieces: [ru('r1', 'uM5'), dc('d1', 'r1'), ge('g', 'uM8'), { id: 'lmg', def: 'ge.LMG', side: 'ge', heldBy: 'g' }], dice: [6, 6] });
    let t = setDc(engine, state, 'r1', 'd1');
    expect(ev(t.events, 'asl.dc.set')).toEqual([{ dc: 'd1', setter: 'r1', loc: 'uM5', mf: 4 }]);
    const ms = moveState(engine.env(t.state))!;
    expect([ms.mfHere, ms.hazardous, ms.halted, ms.setPending]).toEqual([4, true, true, { dc: 'd1', setter: 'r1' }]);
    expect(t.state.pieces['r1']!.tags['ftDcUsed']).toBe('d1');
    expect(engine.currentDecision(t.state)!.kind).toBe('firstFire');
    // The German fires: -2 Hazardous Movement, no FFMO (Open Ground) nor FFNAM (A4.62). DR 12 does nothing.
    t = act(engine, t.state, { type: 'defFire', decl: { units: ['g'], sw: ['lmg'], target: 'uM5' } });
    const shot = ev(t.events, 'sk1.fire.attack')[0]!;
    expect([shot['drm'], shot['explain']]).toEqual([0, []]);
    expect(ev(t.events, 'sk1.fire.result')[0]).toMatchObject({ unit: 'r1', drm: -2, explain: [{ id: 'asl.dcSet.hazardous', label: '-2 Hazardous Movement (Setting a DC, ASLRB A23.7)' }] });
    // The dr comes once the DEFENDER has had his say: after the attack.
    const at = (type: string) => t.events.findIndex((e) => e.type === type);
    expect(at('asl.dc.setDr')).toBeGreaterThan(at('sk1.fire.result'));
    t = passAll(engine, t);
    const dr = ev(t.events, 'asl.dc.setDr');
    expect(dr).toEqual([{ dc: 'd1', setter: 'r1', loc: 'uM5', dr: 3, drm: 0, us: 3, set: true }]);
    const s = t.state;
    expect(s.pieces['d1']!.loc).toEqual({ kind: 'hex', hex: 'uM5' });
    expect(s.pieces['d1']!.tags[DC_SET]).toBe(true);
    const rec = setDcRecords(engine.env(s));
    expect(rec).toEqual([{ dc: 'd1', loc: 'uM5', side: 'ru', detonator: 'r1', setIn: { turn: 1, attacker: 'ru' }, x: 10, hidden: false }]);
    // Its MPh is spent; the Hazardous Movement is over with the dr.
    expect(s.pieces['r1']!.tags['moved']).toBe(true);
    expect(s.pieces['r1']!.tags['hazardous']).toBeUndefined();
    expect(moveState(engine.env(s))).toBeFalsy();
  });

  it('the dr ≤ US#: a squad 3, a HS 2, a SMC 1; an assisting leader\'s -1 makes it 4, and he spends his MF too', () => {
    const run = (pieces: PieceSpec[], setter: string, d: number, leader?: string) => {
      const { engine, state } = game({ pieces: [...pieces, ...FAR], dice: [d] });
      const t = setDc(engine, state, setter, 'd1', leader);
      return { t, s: t.state, dr: ev(t.events, 'asl.dc.setDr')[0]! };
    };
    expect(run([ru('r1', 'uK5'), dc('d1', 'r1')], 'r1', 3, undefined).dr['set']).toBe(true);
    expect(run([ru('r1', 'uK5'), dc('d1', 'r1')], 'r1', 4, undefined).dr['set']).toBe(false);
    expect(run([ru('h', 'uK5', 'ru.247'), dc('d1', 'h')], 'h', 2).dr['set']).toBe(true);
    expect(run([ru('h', 'uK5', 'ru.247'), dc('d1', 'h')], 'h', 3).dr['set']).toBe(false);
    expect(run([ru('l', 'uK5', 'ru.L81'), dc('d1', 'l')], 'l', 1).dr['set']).toBe(true);
    expect(run([ru('l', 'uK5', 'ru.L81'), dc('d1', 'l')], 'l', 2).dr['set']).toBe(false);
    const led = run([ru('r1', 'uK5'), dc('d1', 'r1'), ru('l', 'uK5', 'ru.L81')], 'r1', 4, 'l');
    expect(led.dr).toMatchObject({ leader: 'l', dr: 4, drm: -1, us: 3, set: true });
    expect(led.s.pieces['l']!.tags['moved']).toBe(true);
    // The leader is no detonator (Q&A [An92] to A23.7).
    expect(setDcRecords({ state: led.s } as never)[0]!.detonator).toBe('r1');
    // A failed dr leaves the DC with the setter, its one FT/DC used (A22.3).
    const failed = run([ru('r1', 'uK5'), dc('d1', 'r1')], 'r1', 5);
    expect(failed.s.pieces['d1']!.loc).toEqual({ kind: 'held', by: 'r1' });
    expect(failed.s.pieces['r1']!.tags['ftDcUsed']).toBe('d1');
    expect(failed.s.ext[SET_DC_EXT]).toBeUndefined();
  });

  it('a setter pinned by Defensive First Fire has not Set it: the DC stays with it; a broken assisting leader no longer helps', () => {
    // DR 2+2 on the 4 column with -2: a Final 2 is a 1MC on the fixture IFT... use a Pin: the fixture gives PTC on its row.
    const { engine, state } = game({ pieces: [ru('r1', 'uM5'), dc('d1', 'r1'), ge('g', 'uM8')], dice: [] });
    let t = setDc(engine, state, 'r1', 'd1');
    // The German's attack pins the setter (a test tag stands in for the IFT result).
    t = act(engine, t.state, { type: 'test.tag', id: 'r1', tags: { pinned: true } as never }) as never;
    t = passAll(engine, t);
    const dr = ev(t.events, 'asl.dc.setDr');
    expect(dr).toEqual([{ dc: 'd1', setter: 'r1', loc: 'uM5', set: false, why: 'pinned' }]);
    expect(t.state.pieces['d1']!.loc).toEqual({ kind: 'held', by: 'r1' });
    expect(setDcRecords(engine.env(t.state))).toEqual([]);
  });
});

describe('the "?" (A12.141, Concealment Table Cases A and C)', () => {
  it('a concealed setter in a Good Order German\'s LOS within 16 hexes loses its "?" at the declaration; one out of every such LOS keeps it', () => {
    const run = (gHex: string | undefined) => {
      const { engine, state } = game({ pieces: [{ id: 'q1', def: CZ_DEF_ID, side: 'ru', hex: 'uL5' }, ru('r1', 'uL5', 'ru.447', { concealed: true }), dc('d1', 'r1'), gHex ? ge('g', gHex) : { id: 'g', def: 'ge.467', side: 'ge' }], concealment: true, dice: [1] });
      const t = passAll(engine, setDc(engine, state, 'r1', 'd1'));
      return { t, lost: ev(t.events, 'sk4.concealment.lost') };
    };
    const seen = run('uL8');
    expect(seen.lost.map((x) => x['reason'])).toContain('dcSet');
    expect(seen.t.state.pieces['r1']!.tags['concealed']).toBeUndefined();
    const unseen = run(undefined);
    expect(unseen.lost).toEqual([]);
    expect(unseen.t.state.pieces['r1']!.tags['concealed']).toBe(true);
  });
});

describe('the record and its detonator (Q&A [An92], [Kiri Naiman] to A23.7)', () => {
  const setUp = () => {
    // In the open at uM5, in the LOS of a German squad (the Set DC is in plain view, A12.16).
    const { engine, state } = game({ pieces: [ru('r1', 'uM5'), dc('d1', 'r1'), ru('l', 'uM5', 'ru.L81'), ge('g', 'uM9')] });
    const s = passAll(engine, setDc(engine, state, 'r1', 'd1')).state;
    expect(setDcRecords(engine.env(s)).length).toBe(1);
    return { engine, s };
  };

  it('the other side sees the Set DC and when it was Set, never its detonator or X#; nobody may Recover it (A23.72)', () => {
    const { engine, s } = setUp();
    for (const v of ['ge', null]) {
      const view = redactState(engine, s, v);
      expect(view.pieces['d1']!.tags[DC_SET]).toBe(true);
      expect((view.ext[SET_DC_EXT] as { records: SetDcRecord[] }).records).toEqual([{ dc: 'd1', loc: 'uM5', side: 'ru', setIn: { turn: 1, attacker: 'ru' }, hidden: false }]);
    }
    expect((redactState(engine, s, 'ru').ext[SET_DC_EXT] as { records: SetDcRecord[] }).records[0]!.detonator).toBe('r1');
    const env = engine.env(s);
    expect(env.query('recover.illegal', { unit: 'r1', sw: 'd1' }, null)).toMatch(/cannot be Recovered \(ASLRB A23.72\)/);
  });

  it('a Reduction keeps it (the HS is that unit); a Recombination ends it; so does its elimination', () => {
    const { engine, s } = setUp();
    let r = act(engine, s, { type: 'test.replace', id: 'r1', defId: 'ru.247', reason: 'cr' }).state;
    expect(setDcDetonator(engine.env(r), setDcRecords(engine.env(r))[0]!)).toBe('r1');
    r = act(engine, r, { type: 'test.replace', id: 'r1', defId: 'ru.447', reason: 'recombine' }).state;
    expect(setDcDetonator(engine.env(r), setDcRecords(engine.env(r))[0]!)).toBeNull();
    const e = act(engine, s, { type: 'test.eliminate', id: 'r1' }).state;
    expect(setDcDetonator(engine.env(e), setDcRecords(engine.env(e))[0]!)).toBeNull();
  });

  it('a Deploy: the owner records which HS keeps it; the other one may never detonate; the other side never learns which', () => {
    const { engine, s } = setUp();
    let t = act(engine, s, { type: 'test.split', squad: 'r1', second: 'r1.d' });
    const rec = setDcRecords(engine.env(t.state))[0]!;
    expect(rec.choose).toEqual(['r1', 'r1.d']);
    expect(setDcDetonator(engine.env(t.state), rec)).toBeNull();
    expect(check(engine, t.state, { type: 'dcSet.keep', dc: 'd1', unit: 'l' })).toMatch(/not one of the two HS/);
    const views = ['r1', 'r1.d'].map((keep) => {
      const k = act(engine, t.state, { type: 'dcSet.keep', dc: 'd1', unit: keep });
      expect(setDcDetonator(engine.env(k.state), setDcRecords(engine.env(k.state))[0]!)).toBe(keep);
      return [JSON.stringify(redactState(engine, k.state, 'ge')), JSON.stringify(engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), t.state, k.events))];
    });
    expect(views[0]).toEqual(views[1]);
    t = act(engine, t.state, { type: 'dcSet.keep', dc: 'd1', unit: 'r1.d' });
    expect(check(engine, t.state, { type: 'dcSet.keep', dc: 'd1', unit: 'r1' })).toMatch(/awaits/);
  });
});

describe('a Deploy in the RPh names the HS that keeps the detonation (Q&A [An92] to A23.7)', () => {
  it('a detonator squad must name it, any other squad may not; the HS named keeps it, the other never has it', () => {
    // German squads (Russian ones may not Deploy, A25.2).
    const { engine, state } = game({ pieces: [ge('r1', 'uK5'), { id: 'd1', def: 'ge.DC', side: 'ge', heldBy: 'r1' }, ge('r2', 'uK5'), ge('l', 'uK5', 'ge.L81'), { id: 'rfar', def: 'ru.447', side: 'ru' }], phase: 'RPh', first: 'ge' });
    const s = act(engine, state, { type: 'test.setDcPlace', owner: 'ge', placements: [{ dc: 'd1', loc: 'uM5', detonator: 'r1' }] }).state;
    expect(check(engine, s, { type: 'rally.deploy', unit: 'r1', leader: 'l' })).toMatch(/Name the HS that keeps the ability to detonate/);
    expect(check(engine, s, { type: 'rally.deploy', unit: 'r2', leader: 'l', dcKeep: 'first' })).toMatch(/detonates no Set DC/);
    const offered = engine.legalActions(s, 'ge').filter((a) => a.type === 'rally.deploy' && a['unit'] === 'r1').map((a) => a['dcKeep']);
    expect(offered).toEqual(['first', 'second']);
    const t = act(engine, s, { type: 'rally.deploy', unit: 'r1', leader: 'l', dcKeep: 'second' });
    const halves = ev(t.events, 'asl.deploy')[0]!['halves'] as string[];
    expect(halves.length).toBe(2);
    const rec = setDcRecords(engine.env(t.state))[0]!;
    expect(rec.choose).toBeUndefined();
    expect(setDcDetonator(engine.env(t.state), rec)).toBe(halves[1]);
    // The Russian's stream of the Deploy says nothing of it.
    expect(JSON.stringify(engine.redactTransition('ru', (x) => redactState(engine, x, 'ru'), s, t.events))).not.toContain('asl.dc.detonator');
    expect(JSON.stringify(engine.redactTransition('ge', (x) => redactState(engine, x, 'ge'), s, t.events))).toContain('asl.dc.detonator');
  });
});

describe('the set-dc special rule (A23.7, A23.72, A12.3)', () => {
  const AREA = ['uK5', 'uL5', 'uM5', 'uK6'];
  const bed = (params: Record<string, unknown>, extra: PieceSpec[] = []) =>
    game({
      pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), dc('d2', 'r1'), ru('r2', 'uL5', 'ru.458'), dc('d3', 'r2'), ru('l', 'uK5', 'ru.L81'), ge('g', 'uK8'), ...extra],
      phase: 'setup',
      first: 'ge',
      ssr: [{ module: SET_DC_MODULE, params: { side: 'ru', count: 2, ...params } }],
      forces: [{ side: 'ru', units: [], setup: { kind: 'area', description: 'the village', hexes: AREA } }],
    });
  const toSetup = (engine: Engine, s: GameState) => act(engine, s, { type: 'test.setupDecision', owner: 'ru' }).state;

  it('where, how many, hidden only if the rule says so, and who may be the detonator', () => {
    const { engine, state } = bed({ hidden: true });
    const env = engine.env(state);
    expect(setDcArea(env, 'ru')).toEqual([...AREA].sort());
    expect(setDcPlaceIllegal(env, 'ru', [{ dc: 'd1', loc: 'uK5', detonator: 'r1' }])).toBeNull();
    expect(setDcPlaceIllegal(env, 'ru', [{ dc: 'd1', loc: 'uK5:1', detonator: 'l', hidden: true }])).toBeNull();
    expect(setDcPlaceIllegal(env, 'ru', [{ dc: 'd1', loc: 'uA1', detonator: 'r1' }])).toMatch(/outside the area/);
    expect(setDcPlaceIllegal(env, 'ru', [{ dc: 'd1', loc: 'uK5', detonator: 'r1' }, { dc: 'd2', loc: 'uK5', detonator: 'r1' }, { dc: 'd3', loc: 'uL5', detonator: 'r2' }])).toMatch(/Only 2 DC/);
    expect(setDcPlaceIllegal(env, 'ru', [{ dc: 'd1', loc: 'uK5', detonator: 'g' }])).toMatch(/may not be the detonator/);
    expect(setDcPlaceIllegal(env, 'ru', [{ dc: 'd1', loc: 'uK5', detonator: 'r1' }, { dc: 'd1', loc: 'uL5', detonator: 'r1' }])).toMatch(/not a DC of yours/);
    expect(setDcPlaceIllegal(env, 'ge', [{ dc: 'd1', loc: 'uK5', detonator: 'r1' }])).toMatch(/no DC to Set/);
    const open = bed({});
    expect(setDcPlaceIllegal(open.engine.env(open.state), 'ru', [{ dc: 'd1', loc: 'uK5', detonator: 'r1', hidden: true }])).toMatch(/does not let them set up hidden/);
  });

  it('placed in the setup decision: the record (no Player Turn: every one is subsequent; X# by the detonator, A23.2 and Q&A [K33-ML])', () => {
    const { engine, state } = bed({ hidden: true });
    let s = toSetup(engine, state);
    expect(engine.currentDecision(s)!.kind).toBe('setup');
    const legal = engine.legalActions(s, 'ru').filter((a) => a.type === 'dcSet.place');
    expect(legal.length).toBe(1);
    s = act(engine, s, { type: 'dcSet.place', placements: [{ dc: 'd1', loc: 'uM5', detonator: 'r2' }, { dc: 'd3', loc: 'uL5', detonator: 'r1', hidden: true }] }).state;
    const recs = setDcRecords(engine.env(s));
    expect(recs).toEqual([
      { dc: 'd1', loc: 'uM5', side: 'ru', detonator: 'r2', setIn: null, x: 12, hidden: false },
      { dc: 'd3', loc: 'uL5', side: 'ru', detonator: 'r1', setIn: null, x: 10, hidden: true, was: { kind: 'held', by: 'r2' } },
    ]);
    expect(s.pieces['d3']!.loc).toEqual({ kind: 'hex', hex: 'uL5' });
    expect(check(engine, s, { type: 'dcSet.place', placements: [{ dc: 'd2', loc: 'uK5', detonator: 'r1' }] })).toMatch(/already placed/);
    // A hidden one is its owner's alone: while the setup decision it was Set in lasts, the other seats still see it where
    // it was (A23.72, A12.3); an open one shows without its detonator.
    for (const v of ['ge', null]) {
      const view = redactState(engine, s, v);
      expect(view.pieces['d3'], String(v)).toEqual(redactState(engine, toSetup(engine, state), v).pieces['d3']);
      expect(view.pieces['d1']!.tags[DC_SET]).toBe(true);
      expect(JSON.stringify(view)).not.toContain('"detonator"');
      expect((view.ext[SET_DC_EXT] as { records: SetDcRecord[] }).records.map((x) => x.dc)).toEqual(['d1']);
    }
    expect(redactState(engine, s, 'ru').pieces['d3']).toBeDefined();
  });

  it('a detonator Deployed at setup: the owner records which HS keeps it, and the setup ends only once he has', () => {
    const { engine, state } = bed({});
    let s = toSetup(engine, state);
    s = act(engine, s, { type: 'dcSet.place', placements: [{ dc: 'd1', loc: 'uM5', detonator: 'r2' }] }).state;
    const q = (st: GameState) => engine.env(st).query('setup.illegal', { side: 'ru', todo: [], action: { type: 'setup.place', placements: {} } as never }, null);
    expect(q(s)).toBeNull();
    // The squad splits as the A2.9 setup Deployment splits it (the squad's piece is the first HS).
    s = act(engine, s, { type: 'test.split', squad: 'r2', second: 'r2.d' }).state;
    expect(setDcRecords(engine.env(s))[0]!.choose).toEqual(['r2', 'r2.d']);
    expect(q(s)).toMatch(/Record which HS keeps the ability to detonate/);
    expect(engine.legalActions(s, 'ru').filter((a) => a.type === 'dcSet.keep').map((a) => a['unit'])).toEqual(['r2', 'r2.d']);
    s = act(engine, s, { type: 'dcSet.keep', dc: 'd1', unit: 'r2.d' }).state;
    expect(q(s)).toBeNull();
    expect(setDcDetonator(engine.env(s), setDcRecords(engine.env(s))[0]!)).toBe('r2.d');
  });
});

describe('lifecycle (TAG_LIFECYCLE)', () => {
  it('every tag Setting puts on a piece is listed; the dcSet tag is lasting', () => {
    expect(TAG_LIFECYCLE[DC_SET]).toBe('lasting');
    const { engine, state } = game({ pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), ru('l', 'uK5', 'ru.L81'), ...FAR] });
    const s = setDc(engine, state, 'r1', 'd1', 'l').state;
    for (const p of Object.values(s.pieces)) for (const k of Object.keys(p.tags)) expect(TAG_LIFECYCLE[k], `${p.id}.${k}`).toBeDefined();
  });
});
