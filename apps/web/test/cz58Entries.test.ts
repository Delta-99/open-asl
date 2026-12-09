import { describe, expect, it } from 'vitest';
import type { Action } from '@asl/engine';
import { ASL_TESTBED_CONCEALMENT_SCENARIO, newSk1Game } from '@asl/content';
import { CZ5_DEF_ID, redactState, statics } from '@asl/rules';
import { cz58SetupEntries, ownCzNote, qmarkArt, standInNote, type Cz58Here, type CzDraft } from '../src/game/cz58Entries';

/*
 * The setup wheel's 5/8" "?" entries (ASLRB A12.2, A12.11) at the Russian setup of the full ASL concealment test bed (board
 * u): "Add a ⅝" Dummy stack (2 '?') as a vehicle" and "… as an Emplaced Gun", greyed with the reason; the stack's Covered Arc
 * handles, its claim, its height; "Make this '?' ⅝"" over Infantry; and what each seat's panels show afterwards.
 */
const EMPTY: CzDraft = { dummies: {}, dummies58: {}, big: [] };
const HERE: Cz58Here = { left: 8, total: 8, concealedHere: 0, holdsGun: false, defaultCa: 0 };

function setup() {
  const g = newSk1Game(ASL_TESTBED_CONCEALMENT_SCENARIO, 'cz58-wheel', { los: 'grid' });
  const env = g.engine.env(g.state);
  const map = statics(env).map;
  return { g, env, map };
}

describe('Setup wheel: ⅝" Dummy stacks (A12.11)', () => {
  it('in red terrain of the setup area both claims are offered; in Open Ground, outside the area, or short of "?", greyed with the reason', () => {
    const { env, map } = setup();
    const woods = 'uJ5'; // orchard-road (A12.2)
    const add = (hex: string, here: Partial<Cz58Here> = {}, draft: CzDraft = EMPTY) => cz58SetupEntries(env, 'ru', hex, { ...HERE, ...here }, draft).filter((e) => e.key.startsWith('cz58.add'));
    expect(add(woods).map((e) => [e.label, e.disabled])).toEqual([
      ['Add a ⅝" Dummy stack (2 "?") as a vehicle (8 of 8 "?" left)', false],
      ['Add a ⅝" Dummy stack (2 "?") as an Emplaced Gun (8 of 8 "?" left)', false],
    ]);
    const open = ['C', 'D', 'E', 'F', 'G', 'H'].flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((r) => `u${c}${r}`)).find((h) => map.hex(h) && !env.query('hex.concealmentTerrain', { hex: h }, false))!;
    expect(add(open)[0]).toMatchObject({ disabled: true, hint: expect.stringMatching(/not terrain listed in red.*A12\.12/) });
    expect(add('uCC4')[0]).toMatchObject({ disabled: true, hint: expect.stringMatching(/not in your setup area/) });
    expect(add(woods, { left: 1 })[0]).toMatchObject({ disabled: true, hint: expect.stringMatching(/needs two \(A12\.1 footnote 18\)/) });
    expect(add(woods, {}, { ...EMPTY, dummies: { [woods]: 2 } })[0]).toMatchObject({ disabled: true, hint: expect.stringMatching(/takes no other "\?"/) });
  });

  it('a placed stack: face it on the map, switch its claim, make it taller or take a "?" back', () => {
    const { env } = setup();
    const added = cz58SetupEntries(env, 'ru', 'uJ5', HERE, EMPTY).find((e) => e.key === 'cz58.add.vehicle')!.next as CzDraft;
    expect(added.dummies58).toEqual({ uJ5: { n: 2, claim: 'vehicle', ca: 0 } });
    const entries = cz58SetupEntries(env, 'ru', 'uJ5', { ...HERE, left: 6 }, added);
    expect(entries.map((e) => e.key)).toEqual(['cz58.face', 'cz58.claim', 'cz58.more', 'cz58.less']);
    expect(entries[0]!.next).toBe('face');
    expect(entries[0]!.hint).toMatch(/pick a hexspine on the map/);
    expect((entries[1]!.next as CzDraft).dummies58['uJ5']!.claim).toBe('gun');
    expect((entries[2]!.next as CzDraft).dummies58['uJ5']!.n).toBe(3);
    expect((entries[3]!.next as CzDraft).dummies58['uJ5']).toBeUndefined();
    expect(cz58SetupEntries(env, 'ru', 'uJ5', { ...HERE, left: 0 }, added).find((e) => e.key === 'cz58.more')).toMatchObject({ disabled: true });
  });

  it('"Make this \'?\' ⅝"" toggles a stack\'s OB "?"; over a Gun it is ⅝" by itself (greyed with the reason)', () => {
    const { env } = setup();
    const big = cz58SetupEntries(env, 'ru', 'uK5', { ...HERE, concealedHere: 1 }, EMPTY).find((e) => e.key === 'cz58.big')!;
    expect(big).toMatchObject({ label: 'Make this "?" ⅝"', disabled: false, active: false });
    const on = big.next as CzDraft;
    expect(on.big).toEqual(['uK5']);
    expect(cz58SetupEntries(env, 'ru', 'uK5', { ...HERE, concealedHere: 1 }, on).find((e) => e.key === 'cz58.big')).toMatchObject({ label: 'Make this "?" ½"', active: true });
    expect(cz58SetupEntries(env, 'ru', 'uP2', { ...HERE, concealedHere: 2, holdsGun: true }, EMPTY).find((e) => e.key === 'cz58.big')).toMatchObject({ disabled: true, hint: expect.stringMatching(/holds a Gun or a vehicle, whose Covered Arc it shows \(ASLRB A12\.2\)/) });
  });
});

describe('Panels after the setup: the owner reads his claim, the other seat a ⅝" "?" with a Covered Arc', () => {
  it('the wheel\'s draft is a setup the engine accepts, and each seat reads it as it should', () => {
    const { g } = setup();
    const d = g.engine.currentDecision(g.state)!;
    const base = g.engine.legalActions(g.state, 'ru').find((x) => x.type === 'setup.place') as Action & { placements: Record<string, string> };
    let draft = cz58SetupEntries(g.engine.env(g.state), 'ru', 'uJ5', HERE, EMPTY).find((e) => e.key === 'cz58.add.gun')!.next as CzDraft;
    draft = { ...draft, dummies58: { uJ5: { ...draft.dummies58['uJ5']!, ca: 3 } } };
    const a = { ...base, concealed: [], dummies58: draft.dummies58, decisionId: d.id } as Action;
    expect(g.engine.validate(g.state, a)).toBeNull();
    const s = g.engine.submit(g.state, a).state;
    const own = g.engine.env(s);
    expect(ownCzNote(own, 'uJ5', 'ru')).toBe(' · ⅝" Dummy stack claiming to be an Emplaced Gun, Covered Arc SW (only you know the claim)');
    const mine = Object.values(s.pieces).find((p) => p.defId === CZ5_DEF_ID && p.loc.kind === 'hex' && p.loc.hex === 'uJ5')!;
    expect(qmarkArt(mine, true)).toBe('qmark58');
    const ge = redactState(g.engine, s, 'ge');
    const standIn = Object.values(ge.pieces).find((p) => p.side === 'ru' && p.loc.kind === 'hex' && p.loc.hex === 'uJ5')!;
    expect(qmarkArt(standIn, true)).toBe('qmark58');
    expect(qmarkArt(standIn, false)).toBe('qmark');
    expect(standInNote(standIn)).toBe(' · ⅝", Covered Arc SW');
    expect(ownCzNote(g.engine.env(ge), 'uJ5', 'ru')).toBe('');
  });
});
