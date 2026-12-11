import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { redactState, type FireDeclaration, type SetDcPlacement } from '@asl/rules';
import { act, type PieceSpec } from '../../../packages/rules/test/fixtures';
import { dc, game, ge, ru } from '../../../packages/rules/test/asl/dcSetBed';
import { dcThrowEntries, dcThrowHandles, dcThrowPositionDrm, detonateEntries, setDcCardLine, setDcEntry, setDcLeaderHandles, setDcSetterHandles } from '../src/game/demolition';
import { deployEntries } from '../src/game/deployEntries';

/*
 * The Thrown and Set DC as the player is offered them (ASLRB A23.6, A23.5, A23.7, A23.72): "Throw DC" and "Throw DC at <AFV>" on
 * the target hex's wheel, greyed with the engine's reason, the thrower used at once when only one unit can throw and otherwise
 * chosen by handles with their X#; "Set DC" at the start of a stack's move, the setter and an assisting leader by handles;
 * "Detonate Set DC" on the Set DC's hex with the NTC need; the stack card's Set DC line, its detonator for its owner alone; the
 * Deploy of a squad that detonates a Set DC naming the HS that keeps it.
 *
 * Board u: uK5 a two-level stone building, uL5 woods, the rest Open Ground.
 */

const name = (id: string) => id;
const refusal = (engine: Engine, s: GameState, mode: 'prep' | 'advancing' | 'final' = 'prep', side = 'ru') => (d: FireDeclaration) => engine.env(s).query('fire.illegal', { decl: d, mode, side }, null);
const throws = (engine: Engine, s: GameState, target: string, mode: 'prep' | 'advancing' | 'final' = 'prep', side = 'ru') => dcThrowEntries(engine.env(s), target, mode, side, refusal(engine, s, mode, side), name);

describe('"Throw DC" on the target hex\'s wheel (ASLRB A23.6)', () => {
  it('one unit able to throw: the entry throws with it at once, its hint the +2, the +3 on its own Location and the X#', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uM6'), dc('d1', 'r1'), ge('g', 'uM5')], phase: 'PFPh' });
    const [t, ...rest] = throws(engine, state, 'uM5');
    expect(rest).toEqual([]);
    expect(t!.label).toBe('Throw DC');
    expect(t!.disabled).toBe(false);
    expect(t!.live.map((x) => x.unit)).toEqual(['r1']);
    expect(t!.live[0]!.decl).toEqual({ units: [], sw: ['d1'], target: 'uM5', dcThrow: 'r1' });
    expect(t!.hint).toMatch(/\+2/);
    expect(t!.hint).toMatch(/\+3/);
    expect(t!.hint).toMatch(/X# 10/);
    // The engine accepts the declaration the entry sends.
    expect(engine.validate(state, { type: 'fire', decl: t!.live[0]!.decl, side: 'ru', decisionId: engine.currentDecision(state)!.id } as never)).toBeNull();
  });

  it('no unit holding a DC within a hex of the target: no entry at all', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uM8'), dc('d1', 'r1'), ge('g', 'uM5')], phase: 'PFPh' });
    expect(throws(engine, state, 'uM5')).toEqual([]);
  });

  it('two possible throwers: handles on the map, each with its X#; a pinned one greyed with the engine\'s reason', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uM6'), dc('d1', 'r1'), ru('r2', 'uL5', 'ru.458'), dc('d2', 'r2'), ru('r3', 'uN5', 'ru.447', { pinned: true }), dc('d3', 'r3'), ge('g', 'uM5')], phase: 'PFPh' });
    const [t] = throws(engine, state, 'uM5');
    expect(t!.live.map((x) => x.unit)).toEqual(['r1', 'r2']);
    expect(t!.hint).toMatch(/Choose the thrower on the map/);
    const hs = dcThrowHandles(engine.env(state), t!, 'prep', name);
    expect(hs.map((h) => [h.unit, h.tag, h.disabled])).toEqual([
      ['r1', 'r1 · X# 10', false],
      ['r2', 'r2 · X# 12', false],
      ['r3', 'r3 · NO THROW', true],
    ]);
    expect(hs[2]!.hint).toMatch(/pinned/);
    expect(hs[1]!.decl).toEqual({ units: [], sw: ['d2'], target: 'uM5', dcThrow: 'r2' });
  });

  it('greyed with the reason when no thrower may: up to a higher elevation, or the unit already used a FT/DC this Player Turn (A23.6, A22.3)', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uL5'), dc('d1', 'r1'), ge('g', 'uK5')], phase: 'PFPh' });
    const up = throws(engine, state, 'uK5:1').find((x) => x.label === 'Throw DC')!;
    expect(up.disabled).toBe(true);
    expect(up.hint).toMatch(/higher elevation/);
    const used = game({ pieces: [ru('r1', 'uM6', 'ru.447', { ftDcUsed: 'x' }), dc('d1', 'r1'), ge('g', 'uM5')], phase: 'PFPh' });
    const [u] = throws(used.engine, used.state, 'uM5');
    expect(u!.disabled).toBe(true);
    expect(u!.hint).toMatch(/A22\.3/);
  });

  it('the AFPh: the +1 in the hint (A23.62)', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uM6'), dc('d1', 'r1'), ge('g', 'uM5')], phase: 'AFPh' });
    const [t] = throws(engine, state, 'uM5', 'advancing');
    expect(t!.disabled).toBe(false);
    expect(t!.hint).toMatch(/\+1 \(AFPh/);
  });

  it('"Throw DC at <AFV>" for each AFV it sees there, its hint the Position DRM (A23.5, C7.346)', () => {
    const v: PieceSpec = { id: 'v', def: 'ge.pzivf2', side: 'ge', hex: 'uM5' };
    const { engine, state } = game({ pieces: [ru('r1', 'uM6'), dc('d1', 'r1'), v], phase: 'PFPh' });
    const es = throws(engine, state, 'uM5');
    expect(es.map((e) => e.label)).toEqual(['Throw DC', 'Throw DC at v']);
    const afv = es[1]!;
    expect(afv.vsVehicle).toBe('v');
    expect(afv.live[0]!.decl).toEqual({ units: [], sw: ['d1'], target: 'uM5', dcThrow: 'r1', vsVehicle: 'v' });
    expect(afv.hint).toMatch(/Position DR \+\d/);
    expect(afv.hint).toMatch(/\+2 Thrown DC/);
    expect(afv.hint).toMatch(/TK 16/);
  });
});

describe('"Set DC" at the start of a stack\'s move (ASLRB A23.7)', () => {
  it('one setter, no leader: the entry Sets at once, its hint the need and the Hazardous Movement', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), ge('g', 'uA1')] });
    const e = setDcEntry(engine.env(state), 'uK5', 'ru', name)!;
    expect(e.label).toBe('Set DC (all MF, Hazardous Movement)');
    expect(e.disabled).toBe(false);
    expect(e.live.map((x) => [x.unit, x.dc, x.need])).toEqual([['r1', 'd1', 3]]);
    expect(e.hint).toMatch(/dr ≤ 3/);
    expect(e.hint).toMatch(/Hazardous Movement/);
  });

  it('a leader there: the setter, then the leader by handles with the need his drm gives, and a "no leader" handle', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), ru('h', 'uK5', 'ru.237'), dc('d2', 'h'), ru('l', 'uK5', 'ru.L81'), ge('g', 'uA1')] });
    const env = engine.env(state);
    const e = setDcEntry(env, 'uK5', 'ru', name)!;
    expect(e.live.map((x) => x.unit).sort()).toEqual(['h', 'r1']);
    expect(e.hint).toMatch(/Choose on the map/);
    const setters = setDcSetterHandles(e, name);
    expect(setters.map((h) => h.tag).sort()).toEqual(['h · dr ≤ 2', 'r1 · dr ≤ 3']);
    const r1 = e.live.find((x) => x.unit === 'r1')!;
    const leaders = setDcLeaderHandles(env, e, r1, name, () => null);
    expect(leaders.map((h) => h.tag)).toEqual(['l assists (-1): dr ≤ 4', 'no leader: dr ≤ 3']);
    // The engine accepts each of them.
    const d = engine.currentDecision(state)!;
    expect(engine.validate(state, { type: 'move.setDc', dc: 'd1', setter: 'r1', leader: 'l', side: 'ru', decisionId: d.id } as never)).toBeNull();
  });

  it('greyed with the reason while another stack is moving, or for a unit that has moved (A23.7)', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uK5'), dc('d1', 'r1'), ru('r2', 'uM9'), ge('g', 'uA1')] });
    const moving = act(engine, state, { type: 'move.start', units: ['r2'] }).state;
    const e = setDcEntry(engine.env(moving), 'uK5', 'ru', name)!;
    expect(e.disabled).toBe(true);
    expect(e.hint).toMatch(/finish the moving stack first/);
    // No DC here: no entry.
    expect(setDcEntry(engine.env(state), 'uM9', 'ru', name)).toBeNull();
  });
});

const place = (engine: Engine, s: GameState, p: SetDcPlacement) => act(engine, s, { type: 'test.setDcPlace', owner: 'ru', placements: [p] }).state;

describe('"Detonate Set DC" on the Set DC\'s hex (ASLRB A23.7)', () => {
  it('its detonator and NTC need on the entry; greyed with the reason out of range', () => {
    const g = game({ pieces: [ru('r1', 'uM9', 'ru.458'), dc('d1', 'r1'), ge('g', 'uM5'), ge('gfar', 'uA1')], phase: 'PFPh' });
    const s = place(g.engine, g.state, { dc: 'd1', loc: 'uM5', detonator: 'r1' });
    const [e] = detonateEntries(g.engine.env(s), 'ru', 'uM5', name);
    expect(e).toMatchObject({ dc: 'd1', label: 'Detonate Set DC · ▸ r1: NTC 8', disabled: false });
    expect(e!.hint).toMatch(/36\+ column/);
    expect(detonateEntries(g.engine.env(s), 'ru', 'uM6', name)).toEqual([]);
    // The detonator moved seven hexes away: greyed, the engine's reason.
    const far = act(g.engine, s, { type: 'test.teleport', id: 'r1', hex: 'uF5' }).state;
    const [f] = detonateEntries(g.engine.env(far), 'ru', 'uM5', name);
    expect(f!.disabled).toBe(true);
    expect(f!.hint).toMatch(/Out of range: 7 hexes/);
  });

  it('the stack card: its owner sees the detonator and need, the enemy only what it is; a hidden one is the owner\'s alone', () => {
    const g = game({ pieces: [ru('r1', 'uM9', 'ru.458'), dc('d1', 'r1'), ge('g', 'uA1')], phase: 'PFPh' });
    const s = place(g.engine, g.state, { dc: 'd1', loc: 'uM5', detonator: 'r1' });
    const mine = g.engine.env(redactState(g.engine, s, 'ru'));
    expect(setDcCardLine(mine, mine.state.pieces['d1']!)).toMatch(/detonator 4-5-8 in M9, 4 hexes away, NTC ≤ 8/);
    const theirs = g.engine.env(redactState(g.engine, s, 'ge'));
    const line = setDcCardLine(theirs, theirs.state.pieces['d1']!)!;
    expect(line).toMatch(/^Set DC of the enemy/);
    expect(line).not.toMatch(/M9|4-5-8|NTC ≤/);
    const h = place(g.engine, g.state, { dc: 'd1', loc: 'uM5', detonator: 'r1', hidden: true });
    expect(redactState(g.engine, h, 'ge').pieces['d1']?.loc.kind === 'hex').toBe(false);
    const own = g.engine.env(redactState(g.engine, h, 'ru'));
    expect(setDcCardLine(own, own.state.pieces['d1']!)).toMatch(/hidden from the enemy/);
  });
});

describe('the Deploy of a squad that detonates a Set DC names the HS that keeps it (Q&A to ASLRB A23.7)', () => {
  it('two options per leader, "this counter keeps" and "the new HS keeps", each sending its dcKeep', () => {
    const g = game({ pieces: [ge('g1', 'uM9', 'ge.467'), { id: 'd1', def: 'ge.DC', side: 'ge', heldBy: 'g1' }, ge('l', 'uM9', 'ge.L91'), ru('r', 'uA1')], phase: 'RPh', first: 'ge' });
    const s = act(g.engine, g.state, { type: 'test.setDcPlace', owner: 'ge', placements: [{ dc: 'd1', loc: 'uM5', detonator: 'g1' }] }).state;
    const env = g.engine.env(s);
    const legal = g.engine.legalActions(s, 'ge');
    const [d] = deployEntries(env, s, legal, () => null, Object.values(s.pieces).filter((p) => p.loc.kind === 'hex' && p.loc.hex === 'uM9'), 'ge').filter((x) => x.kind === 'deploy');
    expect(d!.options.map((o) => o.label)).toEqual([expect.stringMatching(/this counter keeps the Set DC detonation$/), expect.stringMatching(/the new HS keeps the Set DC detonation$/)]);
    expect(d!.options.map((o) => o.action['dcKeep'])).toEqual(['first', 'second']);
    expect(g.engine.validate(s, { ...d!.options[1]!.action, side: 'ge', decisionId: g.engine.currentDecision(s)!.id } as never)).toBeNull();
  });
});

describe('each thrower\'s own Position DRM at a predesignated AFV (ASLRB A23.5, C7.346)', () => {
  it('two throwers on opposite hexsides of the AFV: each handle carries its own figure, and the entry names no single one', () => {
    const out: string[] = [];
    for (const vca of [0, 1, 2, 3, 4, 5]) {
      const v: PieceSpec = { id: 'v', def: 'ge.pzivf2', side: 'ge', hex: 'uM5', tags: { vca, ca: vca } };
      const { engine, state } = game({ pieces: [ru('r1', 'uM6'), dc('d1', 'r1'), ru('r2', 'uM4', 'ru.458'), dc('d2', 'r2'), v], phase: 'PFPh' });
      const env = engine.env(state);
      const afv = throws(engine, state, 'uM5').find((e) => e.vsVehicle === 'v')!;
      expect(afv.live.map((t) => t.unit)).toEqual(['r1', 'r2']);
      const hs = dcThrowHandles(env, afv, 'prep', name);
      for (const h of hs) {
        const own = afv.throwers.find((t) => t.unit === h.unit)!;
        const { drm } = dcThrowPositionDrm(env, own.dc, own.unit, 'v', 'prep');
        expect(own.position!.drm).toBe(drm);
        expect(h.tag).toBe(`${h.unit} · X# ${own.x} · Position ${drm >= 0 ? '+' : ''}${drm}`);
        expect(h.hint).toMatch(/^Position DR [+-]\d/);
      }
      // Several throwers: the entry's hint gives each one's figure, and the +3 on the thrower's own Location (A23.6).
      expect(afv.hint).toMatch(/each thrower's own, on his handle/);
      expect(afv.hint).toMatch(/r1 X# \d+, Position DR [+-]\d.*; r2 X# \d+, Position DR [+-]\d/);
      expect(afv.hint).toMatch(/own Location is attacked too, \+3/);
      out.push(hs.map((h) => h.tag).join(' | '));
    }
    // Facing the M column, one of them throws through the hull front and the other at its rear.
    expect(out.some((x) => /Position (\S+) \| .*Position (\S+)/.exec(x)![1] !== /Position (\S+) \| .*Position (\S+)/.exec(x)![2])).toBe(true);
  });

  it('two throwers of a plain Throw DC: the hint has the +3 on the thrower\'s own Location too (A23.6)', () => {
    const { engine, state } = game({ pieces: [ru('r1', 'uM6'), dc('d1', 'r1'), ru('r2', 'uL5', 'ru.458'), dc('d2', 'r2'), ge('g', 'uM5')], phase: 'PFPh' });
    const [t] = throws(engine, state, 'uM5');
    expect(t!.hint).toMatch(/Choose the thrower on the map/);
    expect(t!.hint).toMatch(/own Location is attacked too, \+3/);
  });
});

describe('greyed reasons name units, never piece ids', () => {
  it('a detonator that already used a FT/DC this Player Turn: the Detonate entry names the unit and the DC (ASLRB A22.3)', () => {
    const det = 'ru.0.3.ru.458.1';
    const used = 'ru.2.1.ru.237.1.sw1';
    const g = game({ pieces: [ru(det, 'uM9', 'ru.458'), dc('d1', det), ru('ru.2.1.ru.237.1', 'uA8', 'ru.237'), dc(used, 'ru.2.1.ru.237.1'), ge('g', 'uM5'), ge('gfar', 'uA1')], phase: 'PFPh' });
    let s = place(g.engine, g.state, { dc: 'd1', loc: 'uM5', detonator: det });
    s = act(g.engine, s, { type: 'test.tag', id: det, tags: { ftDcUsed: used } as never }).state;
    const [e] = detonateEntries(g.engine.env(s), 'ru', 'uM5', name);
    expect(e!.disabled).toBe(true);
    expect(e!.hint).toMatch(/A22\.3/);
    expect(e!.hint).not.toMatch(/ru\.\d/);
    expect(e!.hint).toMatch(/4-5-8/);
    expect(e!.hint).toMatch(/DC/);
  });

  it('a setter that already used a FT/DC: the Set DC entry names the unit (ASLRB A22.3)', () => {
    const u = 'ru.0.4.ru.447.1';
    const { engine, state } = game({ pieces: [ru(u, 'uK5', 'ru.447', { ftDcUsed: 'ru.0.4.ru.447.1.sw2' }), dc('ru.0.4.ru.447.1.sw1', u), dc('ru.0.4.ru.447.1.sw2', u), ge('g', 'uA1')] });
    const e = setDcEntry(engine.env(state), 'uK5', 'ru', name)!;
    expect(e.disabled).toBe(true);
    expect(e.hint).not.toMatch(/ru\.\d/);
  });
});
