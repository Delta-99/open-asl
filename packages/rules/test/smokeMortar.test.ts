import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState } from '@asl/engine';
import { sk2CoreModules } from '../src/sk2';
import { sk3CoreModules } from '../src/sk3';
import { COUNTERS, RU_VS_GE, act, makeEngine, type PieceSpec } from './fixtures';
import { caChangeDrm } from '../src/sk2/arc';
import type { CounterDef } from '../src/common/statics';

/*
 * The Smoke Mortar (SK4 7.5; ASLRB D13.32): "any hex of the firer's choice that is at a range of 1-3 hexes from the AFV
 * within its LOS and TCA"; "A moving/Non-Stopped AFV must add +2 to its sM usage DR"; BU +1 (D13.3); Hindrance DRM
 * between the AFV and its target hex.
 */

COUNTERS['test.smV'] = { ...COUNTERS['ge.pzivf2']!, id: 'test.smV', smoke: [{ kind: 'sM', n: 8 }] } as CounterDef;
for (const mg of ['bmg', 'cmg']) COUNTERS[`test.smV.${mg}`] = { ...COUNTERS[`ge.pzivf2.${mg}`]!, id: `test.smV.${mg}` };

const extra = [...sk2CoreModules, ...sk3CoreModules];
const smV = (hex: string, tags: Record<string, string | number | boolean> = {}): PieceSpec => ({ id: 'm4', def: 'test.smV', side: 'ge', hex, tags: { vca: 0, ca: 0, ...tags } });
const passDff = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const play = (engine: Engine, state: GameState, ...actions: (Omit<Action, 'decisionId' | 'side'> & { side?: string })[]) => {
  let s = state;
  for (const a of actions) s = passDff(engine, act(engine, s, a).state);
  return s;
};
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const germanMoves = (pieces: PieceSpec[], dice: number[]) => makeEngine({ pieces, scenario: { ...RU_VS_GE, firstSide: 'ge' }, extra, startPhase: 'MPh', dice });

describe('the Smoke Mortar usage DR (SK4 7.5; ASLRB D13.32)', () => {
  it('a BU AFV that entered a hex and Stopped still adds +2 for moving, and +1 BU (Q&A to D13.32: "Yes")', () => {
    const { engine, state } = germanMoves([smV('yM8')], [3, 3, 3, 3, 3, 3, 3, 3]);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'move.step', to: 'yM7' }, { type: 'vmove.stop' }, { type: 'vmove.delay' });
    const r = act(engine, s, { type: 'vmove.smoke', target: 'yM5' });
    // 3+3 +1 BU +2 moved = 9 > 8: not fired (without the +2 it would be 7, and fired).
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ kind: 'sM', dr: [3, 3], drm: 3, placed: false, hex: 'yM5' });
  });

  it('a Non-Stopped AFV adds +2; one that only started and Stopped in its hex does not (C.8: no new hex entered)', () => {
    const moving = germanMoves([smV('yM8', { ce: true })], [1, 1, 1, 1, 3, 3]);
    let s = play(moving.engine, moving.state, { type: 'vmove.start', vehicle: 'm4' });
    expect(ev(act(moving.engine, s, { type: 'vmove.smoke', target: 'yM5' }), 'sk3.vehicle.smoke')[0]).toMatchObject({ drm: 2, placed: true });
    const still = germanMoves([smV('yM8', { ce: true })], [1, 1, 1, 1, 3, 3]);
    s = play(still.engine, still.state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'vmove.stop' });
    expect(ev(act(still.engine, s, { type: 'vmove.smoke', target: 'yM5' }), 'sk3.vehicle.smoke')[0]).toMatchObject({ drm: 0, placed: true });
  });
});

describe('a Smoke Mortar in the opponent\'s MPh (SK4 7.5; ASLRB D13.2)', () => {
  // The Russians move a T-34 in yM9; the German sM8 panzer in yM4 faces it (hull and turret toward spine 3).
  const russiansMove = (dice: number[]) =>
    makeEngine({
      pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM9', tags: { vca: 0, ca: 0 } }, smV('yM4', { vca: 3, ca: 3, ce: true })],
      scenario: RU_VS_GE,
      extra,
      startPhase: 'MPh',
      dice,
    });

  it('is offered after an expenditure in its LOS, at each hex 1 to 3 hexes away in its TCA and LOS, and places Smoke there', () => {
    const { engine, state } = russiansMove([2, 2, 2, 2, 2, 2]);
    const s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    expect(engine.currentDecision(s)!.kind).toBe('firstFire');
    const offers = engine.legalActions(s, 'ge').filter((a) => a.type === 'defSmoke');
    expect(offers.length).toBeGreaterThan(0);
    for (const a of offers) {
      expect(a['vehicle']).toBe('m4');
      expect(engine.validate(s, a as never)).toBeNull();
    }
    expect(offers.map((a) => a['target'])).toContain('yM7');
    // Validation asks for the hex, as in the AFV's own MPh.
    expect(engine.validate(s, { type: 'defSmoke', vehicle: 'm4', side: 'ge', decisionId: engine.currentDecision(s)!.id } as never)).toMatch(/Choose a hex/);
    const r = act(engine, s, { type: 'defSmoke', vehicle: 'm4', target: 'yM7' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ kind: 'sM', hex: 'yM7', placed: true, drm: 0 });
    // The dispenser is no weapon: the panzer may still fire at the T-34 (Q&A to D13.2 [VFTT #13]), and tries no second smoke.
    expect(engine.currentDecision(r.state)!.kind).toBe('firstFire');
    expect(engine.legalActions(r.state, 'ge').some((a) => a.type === 'defSmoke')).toBe(false);
  });
});

describe('a Smoke Mortar fired after a TCA change pays Case A (SK4 7.5; ASLRB D13.32)', () => {
  const labels = (p: Record<string, unknown>) => ((p['explain'] as { label: string }[] | undefined) ?? []).map((n) => n.label);

  it('in its own MPh: a hex behind it is offered; Case A +2 (Fast Turret, two hexspines to the nearest TCA holding it) on the usage DR; the turret turns only if it fires', () => {
    // CE, started and Stopped in its hex (no +2): yM10 lies behind its TCA (spine 0); TCA 2 holds it, two hexspines away.
    const miss = germanMoves([smV('yM8', { ce: true })], [6, 6, 6, 6]);
    let s = play(miss.engine, miss.state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'vmove.stop' });
    expect(miss.engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.smoke' && a['target'] === 'yM10')).toBe(true);
    let r = act(miss.engine, s, { type: 'vmove.smoke', target: 'yM10' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ kind: 'sM', hex: 'yM10', drm: caChangeDrm('T', 2), placed: false, caChange: { tca: 2, spines: 2 } });
    expect(r.state.pieces['m4']!.tags['ca']).toBe(0);

    const hit = germanMoves([smV('yM8', { ce: true })], [2, 2, 2, 2]);
    s = play(hit.engine, hit.state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'vmove.stop' });
    r = act(hit.engine, s, { type: 'vmove.smoke', target: 'yM10' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ placed: true, caChange: { tca: 2, spines: 2, drm: 2 } });
    expect(r.state.pieces['m4']!.tags['ca']).toBe(2);
    // In its own MPh no turn record is kept: its later Bounding First Fire pays no Case A (C5.13).
    expect(r.state.pieces['m4']!.tags['tcaTurnPhase']).toBeUndefined();
  });

  it('a TCA already turned with a Delay MP pays nothing (Q&A to D13.32: "Does the Sherman pay a +1 DRM ... ? No")', () => {
    const { engine, state } = germanMoves([smV('yM8', { ce: true })], [2, 2, 2, 2]);
    const s = play(engine, state, { type: 'vmove.start', vehicle: 'm4' }, { type: 'vmove.stop' }, { type: 'vmove.turret', tca: 3 }, { type: 'vmove.delay' });
    const r = act(engine, s, { type: 'vmove.smoke', target: 'yM10' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ drm: 0, placed: true });
    expect(ev(r, 'sk3.vehicle.smoke')[0]!['caChange']).toBeUndefined();
  });

  it('in the opponent\'s MPh: the turn is kept for the phase, and the MA\'s later Defensive First Fire in that CA pays the same Case A (D3.51)', () => {
    // The German sM8 panzer in yM4 faces north (TCA 0); the T-34 starts in yM9 behind it; yM6 is two hexes south.
    const { engine, state } = makeEngine({
      pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM9', tags: { vca: 0, ca: 0 } }, smV('yM4', { vca: 0, ca: 0, ce: true })],
      scenario: RU_VS_GE,
      extra,
      startPhase: 'MPh',
      dice: [2, 2, 4, 4, 4, 4, 4, 4],
    });
    const s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    const r = act(engine, s, { type: 'defSmoke', vehicle: 'm4', target: 'yM6' });
    expect(ev(r, 'sk3.vehicle.smoke')[0]).toMatchObject({ placed: true, caChange: { tca: 2, spines: 2, drm: 2 } });
    expect(r.state.pieces['m4']!.tags['ca']).toBe(2);
    expect(r.state.pieces['m4']!.tags['tcaTurnSpines']).toBe(2);
    // The MA now fires at the T-34 in yM9 (in the new TCA) and owes the turn's Case A.
    const shot = engine.legalActions(r.state, 'ge').find((a) => a.type === 'defFire.ordnance' && (a['shot'] as { target: string }).target === 'yM9');
    expect(shot).toBeDefined();
    const fired = act(engine, r.state, shot as never);
    expect(labels(ev(fired, 'sk2.ordnance.shot')[0]!)).toContain(`+${caChangeDrm('T', 2)} Covered Arc change (the turret turned earlier this phase)`);
  });

  it('the next Player Turn: the dispenser is offered again and the turn record is gone', () => {
    const { engine, state } = makeEngine({
      pieces: [{ id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'yM9', tags: { vca: 0, ca: 0 } }, smV('yM4', { vca: 0, ca: 0, ce: true })],
      scenario: RU_VS_GE,
      extra,
      startPhase: 'MPh',
      dice: [2, 2, ...Array(60).fill(3)],
    });
    let s = act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state;
    s = act(engine, s, { type: 'defSmoke', vehicle: 'm4', target: 'yM6' }).state;
    s = passDff(engine, s);
    // Through to the German Player Turn's MPh.
    for (let i = 0; i < 80 && !(s.attacker === 'ge' && s.phase === 'MPh'); i++) {
      const d = engine.currentDecision(s)!;
      const side = d.owner ?? s.attacker;
      const end = engine.legalActions(s, side as string).find((a) => ['vmove.end', 'endPhase', 'defPass', 'pass'].includes(a.type));
      s = act(engine, s, (end ?? engine.legalActions(s, side as string)[0]) as never).state;
    }
    expect(s.attacker).toBe('ge');
    expect(s.pieces['m4']!.tags['smokeUsed']).toBeUndefined();
    expect(s.pieces['m4']!.tags['tcaTurnPhase']).toBeUndefined();
    s = play(engine, s, { type: 'vmove.start', vehicle: 'm4' });
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.smoke')).toBe(true);
  });
});
