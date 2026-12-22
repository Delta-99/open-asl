import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { inCoveredArc, nearestSpine, panzerfaustModule, pfIllegal, simplePfShots, simpleShots, statics } from '../src';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';

/*
 * "A unit may not fire outside its hex when an enemy unit is in its hex" (SK4 3.2.2.1; ASLRB A7.212). That holds for
 * ordnance as for the IFT: a Gun crew, a Mortar or a PF firer sharing its hex with an enemy AFV may shoot at that AFV, but
 * not at a squad a few hexes away. Once the AFV has gone it fires out of the hex again.
 */

const extra = [...sk2CoreModules, ...sk3CoreModules, panzerfaustModule];

/** German PFPh, October 1944 (Panzerfausts): a crew with an AT Gun and a squad with a Mortar in yK5; a Russian squad in yK7, in the Gun's
 * Covered Arc and in PF range. */
function game(tankHex: string | null, ca?: number): { engine: Engine; state: GameState } {
  if (ca === undefined) {
    const probe = game(tankHex, 0);
    const map = statics(probe.engine.env(probe.state)).map;
    const [from, to] = [map.hex('yK5')!.cube, map.hex('yK7')!.cube];
    return game(tankHex, inCoveredArc(from, 0, to) ? 0 : nearestSpine(from, 0, to)!);
  }
  const pieces: PieceSpec[] = [
    { id: 'c', def: 'ge.228c', side: 'ge', hex: 'yK5' },
    { id: 'gun', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca } },
    { id: 'u', def: 'ge.467', side: 'ge', hex: 'yK5' },
    { id: 'm', def: 'ge.MTR', side: 'ge', heldBy: 'u' },
    { id: 'r', def: 'ru.447', side: 'ru', hex: 'yK7' },
    ...(tankHex ? [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: tankHex, tags: { vca: 0, ca: 0 } } as PieceSpec] : []),
  ];
  return makeEngine({
    scenario: {
      ...RU_VS_GE,
      firstSide: 'ge',
      date: '10 October 1944',
      month: 10,
      forces: [
        { id: 'ge', group: 'G', side: 'ge', units: [{ def: 'ge.467', count: 1 }], setup: { kind: 'area', description: '', hexes: [] } },
        { id: 'ru', group: 'R', side: 'ru', units: [{ def: 'ru.T34M43', count: 1 }], setup: { kind: 'area', description: '', hexes: [] } },
      ],
    },
    extra,
    startPhase: 'PFPh',
    dice: Array(60).fill(4),
    pieces,
  });
}

const refusal = (engine: Engine, s: GameState, a: Record<string, unknown>) =>
  engine.validate(s, { ...a, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
const gunAtSquad = { type: 'fire.ordnance', shot: { weapon: 'gun', target: 'yK7', targetType: 'ITT' } };
const mortarAtSquad = { type: 'fire.ordnance', shot: { weapon: 'm', target: 'yK7', targetType: 'ATT' } };

describe('Ordnance from a hex an enemy unit shares (SK4 3.2.2.1; ASLRB A7.212)', () => {
  it('a Gun and a Mortar may not fire out of a hex holding an enemy AFV, nor are such shots offered', () => {
    const { engine, state } = game('yK5');
    expect(refusal(engine, state, gunAtSquad)).toMatch(/enemy unit is in its hex/);
    expect(refusal(engine, state, mortarAtSquad)).toMatch(/enemy unit is in its hex/);
    const offered = simpleShots(engine.env(state), 'ge', ['yK7'], 'prep');
    expect(offered.filter((s) => s.target === 'yK7')).toEqual([]);
  });

  it('a shot at the AFV in its own hex is not refused for it', () => {
    const { engine, state } = game('yK5');
    // Firing within its hex, on the first column of the To Hit Table (ASLRB C5.5).
    expect(refusal(engine, state, { type: 'fire.ordnance', shot: { weapon: 'gun', target: 'yK5', targetType: 'VTT' } })).toBeNull();
    expect(pfIllegal(engine.env(state), 'ge', { unit: 'u', target: 'yK5', targetType: 'VTT', targetUnit: 't34' }, 'prep')).toBeNull();
  });

  it('a PF may not be fired out of the hex either', () => {
    const { engine, state } = game('yK5');
    const env = engine.env(state);
    expect(pfIllegal(env, 'ge', { unit: 'u', target: 'yK7', targetType: 'VTT', targetUnit: 't34' }, 'prep')).toMatch(/enemy unit is in its hex/);
    expect(simplePfShots(env, 'ge', 'prep', ['yK5', 'yK7']).map((s) => s.target)).not.toContain('yK7');
  });

  it('with the AFV elsewhere the same shots are legal, and the Gun fires and the phase goes on', () => {
    const { engine, state } = game('yN5');
    expect(refusal(engine, state, gunAtSquad)).toBeNull();
    expect(refusal(engine, state, mortarAtSquad)).toBeNull();
    const after = act(engine, state, gunAtSquad).state;
    expect(engine.currentDecision(after)).toBeTruthy();
  });
});

/*
 * The other side of the rule: a Gun or MA may fire INTO its own hex, which is part of its Covered Arc (SK4 3.2.4). A
 * vehicle's Bounding First Fire may be "vs units in the AFV's own hex" (SK4 3.3.2.2), and full ASL agrees (ASLRB C5.5,
 * Firing Within Hex; the Q&A to C3.2 "Can a Gun fire in its own hex? Yes"). The shot takes the To Hit Table's first
 * column with the +2 of chart case 10; only the Area Target Type is barred there (SK4 3.2.4).
 */
function sharedHex(phase: 'PFPh' | 'MPh') {
  return makeEngine({
    scenario: { ...RU_VS_GE, date: '10 October 1944', month: 10 },
    extra,
    startPhase: phase,
    dice: [2, 2, 6, 6, ...Array(80).fill(4)],
    pieces: [
      { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yK5', tags: { vca: 0, ca: 0 } },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'yK5' },
      { id: 'g2', def: 'ge.467', side: 'ge', hex: 'yK8' },
    ],
  });
}
const ruAct = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { ...a, side: 'ru', decisionId: engine.currentDecision(s)!.id } as never);

describe('Ordnance fired into its own hex (SK4 3.2.4, 3.3.2.2; ASLRB C5.5)', () => {
  it('an AFV fires its MA on the Infantry Target Type at a squad in its own hex, offered and resolved with case 10; not the Area Target Type, not out of the hex', () => {
    const { engine, state } = sharedHex('PFPh');
    const env = engine.env(state);
    const own = { type: 'fire.ordnance', shot: { weapon: 't34', target: 'yK5', targetType: 'ITT' } };
    expect(ruAct(engine, state, own)).toBeNull();
    expect(ruAct(engine, state, { type: 'fire.ordnance', shot: { weapon: 't34', target: 'yK5', targetType: 'ATT' } })).toMatch(/Area Target Type cannot be used/);
    expect(ruAct(engine, state, { type: 'fire.ordnance', shot: { weapon: 't34', target: 'yK8', targetType: 'ITT' } })).toMatch(/may only fire at that hex/);
    expect(simpleShots(env, 'ru', ['yK5', 'yK8'], 'prep').filter((s) => s.weapon === 't34').map((s) => [s.target, s.targetType])).toContainEqual(['yK5', 'ITT']);
    expect(simpleShots(env, 'ru', ['yK5', 'yK8'], 'prep').some((s) => s.weapon === 't34' && (s.target === 'yK8' || s.targetType === 'ATT'))).toBe(false);
    const t = act(engine, state, own);
    const shot = t.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { range: number; th: number; explain: { id: string }[]; outcome: string };
    expect(shot.range).toBe(0);
    expect(shot.th).toBeGreaterThan(0);
    expect(shot.explain.map((x) => x.id)).toContain('sk3.th.withinHex');
    expect(shot.outcome).toBe('hit');
    // Into the next Player Turn: the PFPh marker is gone and the MA may fire again.
    let s = t.state;
    for (let i = 0; i < 20 && !(s.attacker === 'ge' && s.phase === 'PFPh'); i++) {
      const d = engine.currentDecision(s);
      if (!d) break;
      s = act(engine, s, d.kind === 'firstFire' ? { type: 'defPass' } : d.kind === 'ccDeclare' ? { type: 'cc.declare', attacks: [] } : { type: 'endPhase' }).state;
    }
    expect(s.attacker).toBe('ge');
    expect(s.pieces['t34']!.tags['fire']).toBeUndefined();
  });

  it('a moving AFV fires its MA as Bounding First Fire at a squad in the hex it stands in (SK4 3.3.2.2)', () => {
    const { engine, state } = sharedHex('MPh');
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
    const bff = { type: 'vmove.bff', shot: { weapon: 't34', target: 'yK5', targetType: 'ITT' } };
    expect(ruAct(engine, s, bff)).toBeNull();
    expect(engine.legalActions(s, 'ru')).toContainEqual(expect.objectContaining({ type: 'vmove.bff', shot: expect.objectContaining({ target: 'yK5', targetType: 'ITT' }) }));
    const t = act(engine, s, bff);
    expect(t.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload).toMatchObject({ mode: 'bounding', range: 0 });
  });
});

describe("A Gun's own hex in its Covered Arc during the enemy MPh (SK4 3.2.4)", () => {
  /** Russian MPh: a T-34 drives into yK5, where a German crew mans an AT Gun facing hexspine 0, from `from`. */
  function drivenIn(from: string, vca: number) {
    const { engine, state } = makeEngine({
      scenario: { ...RU_VS_GE, date: '10 October 1944', month: 10 },
      extra,
      startPhase: 'MPh',
      dice: Array(80).fill(4),
      pieces: [
        { id: 'c', def: 'ge.228c', side: 'ge', hex: 'yK5' },
        { id: 'gun', def: 'ge.AT75L', side: 'ge', heldBy: 'c', tags: { ca: 0 } },
        { id: 't34', def: 'ru.T34M43', side: 'ru', hex: from, tags: { vca, ca: vca } },
      ],
    });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    while (engine.currentDecision(s)?.owner === 'ge') s = act(engine, s, { type: 'defPass' }).state;
    s = act(engine, s, { type: 'move.step', to: 'yK5' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    return { engine, state: s };
  }
  const vtt = (ca?: number) => ({ type: 'fire.ordnance', shot: { weapon: 'gun', target: 'yK5', targetType: 'VTT', targetUnit: 't34', ...(ca !== undefined ? { ca } : {}) } });
  const defVtt = (ca?: number) => ({ ...vtt(ca), type: 'defFire.ordnance' });

  it('entered through a hexside of the CA: the Gun fires at it as it faces', () => {
    const probe = drivenIn('yK6', 0);
    const map = statics(probe.engine.env(probe.state)).map;
    const gunAt = map.hex('yK5')!.cube;
    const inside = map.neighbors('yK5').find((h) => inCoveredArc(gunAt, 0, map.hex(h)!.cube))!;
    const outside = map.neighbors('yK5').find((h) => !inCoveredArc(gunAt, 0, map.hex(h)!.cube))!;
    // A vehicle drives into one of the two hexes beside its VCA hexspine: the adjacent hexes of that arc.
    const facing = (h: string) => [0, 1, 2, 3, 4, 5].find((v) => inCoveredArc(map.hex(h)!.cube, v, gunAt))!;
    const fromIn = drivenIn(inside, facing(inside));
    expect(refusal(fromIn.engine, fromIn.state, defVtt())).toBeNull();
    const fromOut = drivenIn(outside, facing(outside));
    expect(refusal(fromOut.engine, fromOut.state, defVtt())).toMatch(/entered this hex from outside the Covered Arc/);
    // Turned to the hexside it came through (with the Case 8 penalty), the shot is legal and resolves.
    const turn = nearestSpine(gunAt, 0, map.hex(outside)!.cube)!;
    expect(refusal(fromOut.engine, fromOut.state, defVtt(turn))).toBeNull();
    const t = act(fromOut.engine, fromOut.state, defVtt(turn));
    const shot = t.events.find((e) => e.type === 'sk2.ordnance.shot')!.payload as { range: number; caChange: number };
    expect(shot).toMatchObject({ range: 0 });
    expect(shot.caChange).toBeGreaterThan(0);
    expect(t.state.pieces['gun']!.tags['ca']).toBe(turn);
  });
});
