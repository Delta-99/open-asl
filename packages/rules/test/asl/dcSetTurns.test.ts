import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { DC_SET, TAG_LIFECYCLE, setDcRecords, setDcDetonator, setThisPlayerTurn } from '../../src';
import { act } from '../fixtures';
import { check, dc, game, ge, passAll, ru, setDc } from './dcSetBed';

/*
 * A DC Set in play across Player Turns (ASLRB A23.7, A22.3, A4.62): the Russian 4-4-7 Sets its DC in its MPh with an 8-1
 * assisting, the German First Fires on the expenditure; the Player Turn ends and the next ones begin with the record intact
 * (detonation is for a subsequent Player Turn), every Player Turn tag gone, and the units moving, firing and attacked as any.
 */

/** Ends phases (passing every interrupt) until `phase` of `attacker`'s Player Turn. */
function until(engine: Engine, s0: GameState, phase: string, attacker: string) {
  let s = s0;
  for (let i = 0; i < 300 && !(s.phase === phase && s.attacker === attacker && s !== s0); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((x) => x.type === 'defPass') ?? legal.find((x) => x.type === 'move.end') ?? legal.find((x) => x.type === 'endPhase') ?? legal.find((x) => x.type === 'rally.done' || x.type === 'rout.pass' || x.type === 'advance.done') ?? legal[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  expect(s.attacker).toBe(attacker);
  return s;
}
const playerTurnTags = (s: GameState, id: string) => Object.keys(s.pieces[id]!.tags).filter((t) => TAG_LIFECYCLE[t] !== 'lasting');

describe('a Set DC across Player Turns (A23.7)', () => {
  it('Set in the MPh; the next Player Turns begin with the record intact and every Player Turn tag gone; the setter moves, fires and is attacked as any unit', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uM5'), dc('d1', 'r1'), ru('l', 'uM5', 'ru.L81'), ge('g', 'uM9')], dice: [2] });
    let s = passAll(engine, setDc(engine, state, 'r1', 'd1', 'l')).state;
    const rec = setDcRecords(engine.env(s))[0]!;
    expect(rec).toMatchObject({ dc: 'd1', loc: 'uM5', detonator: 'r1', setIn: { turn: 1, attacker: 'ru' } });
    expect(setThisPlayerTurn(engine.env(s), rec)).toBe(true);
    // The same MPh: neither may move again; the setter may not use another DC (A22.3).
    expect(check(engine, s, { type: 'move.start', units: ['r1'] })).toMatch(/already moved/);
    expect(check(engine, s, { type: 'move.start', units: ['l'] })).toMatch(/already moved/);

    // The German Player Turn: the record is there, the Player Turn's tags are gone, nobody may Recover the DC.
    s = until(engine, s, 'RPh', 'ge');
    const env = engine.env(s);
    expect(setDcRecords(env)).toEqual([rec]);
    expect(setThisPlayerTurn(env, rec)).toBe(false);
    expect(setDcDetonator(env, rec)).toBe('r1');
    for (const id of ['r1', 'l']) expect(playerTurnTags(s, id), id).toEqual([]);
    expect(s.pieces['d1']!.loc).toEqual({ kind: 'hex', hex: 'uM5' });
    expect(s.pieces['d1']!.tags[DC_SET]).toBe(true);
    // The German fires at the setter's Location in his PFPh: an ordinary attack, no Hazardous Movement any more.
    s = until(engine, s, 'PFPh', 'ge');
    const t = act(engine, s, { type: 'fire', decl: { units: ['g'], sw: [], target: 'uM5' } });
    for (const r of t.events.filter((e) => e.type === 'sk1.fire.result')) expect(JSON.stringify(r.payload)).not.toContain('Hazardous');
    s = t.state;

    // The next Russian Player Turn: the setter moves and fires; the Set DC stays where it was Set.
    s = until(engine, s, 'PFPh', 'ru');
    if (!s.pieces['r1']!.tags['broken'] && !s.pieces['r1']!.tags['pinned']) expect(check(engine, s, { type: 'fire', decl: { units: ['r1'], sw: [], target: 'uM9' } })).toBeNull();
    s = until(engine, s, 'MPh', 'ru');
    if (!s.pieces['r1']!.tags['broken']) expect(check(engine, s, { type: 'move.start', units: ['r1'] })).toBeNull();
    expect(setDcRecords(engine.env(s))).toEqual([rec]);
    expect(s.pieces['d1']!.loc).toEqual({ kind: 'hex', hex: 'uM5' });
  });

  it('a setter pinned by the German\'s Defensive First Fire: no Set DC; the next Player Turn it may try again', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uM5'), dc('d1', 'r1'), ge('g', 'uM9')] });
    let t = setDc(engine, state, 'r1', 'd1');
    t = act(engine, t.state, { type: 'test.tag', id: 'r1', tags: { pinned: true } as never }) as never;
    let s = passAll(engine, t).state;
    expect(setDcRecords(engine.env(s))).toEqual([]);
    expect(s.pieces['d1']!.loc).toEqual({ kind: 'held', by: 'r1' });
    s = until(engine, s, 'MPh', 'ru');
    expect(playerTurnTags(s, 'r1')).toEqual([]);
    expect(check(engine, s, { type: 'move.setDc', setter: 'r1', dc: 'd1' })).toBeNull();
  });
});
