import { describe, expect, it } from 'vitest';
import type { Engine, GameState } from '@asl/engine';
import { aslCoreModules, humanWaveState, piecesModule, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, RU_VS_GE, type PieceSpec } from '../fixtures';

/*
 * A Human Wave entering the Location of a Disrupted enemy unit (ASLRB A19.12 "during any phase it occupies the same
 * Location as" a receiving enemy unit it surrenders; A20.21; A25.23). The surrender is asked on top of the Human Wave's next
 * decision, at once, and answered before the Wave goes on; nothing of it is left beneath the phase decision to come up later,
 * out of turn. Board u, Open Ground: the chain in E3–E5, the target a German 4-6-7 in I4, a Disrupted German 4-6-7 in G3.
 */

const ASL = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const CHAIN: PieceSpec[] = [
  { id: 'l', def: 'ru.L81', side: 'ru', hex: 'uE4' },
  { id: 'a1', def: 'ru.447', side: 'ru', hex: 'uE3' },
  { id: 'a2', def: 'ru.447', side: 'ru', hex: 'uE3' },
  { id: 'b1', def: 'ru.447', side: 'ru', hex: 'uE4' },
  { id: 'b2', def: 'ru.447', side: 'ru', hex: 'uE4' },
  { id: 'c1', def: 'ru.447', side: 'ru', hex: 'uE5' },
  { id: 'c2', def: 'ru.447', side: 'ru', hex: 'uE5' },
];
const UNITS = CHAIN.map((p) => p.id).sort();
const PIECES: PieceSpec[] = [
  ...CHAIN,
  { id: 'g', def: 'ge.467', side: 'ge', hex: 'uI4' },
  { id: 'd', def: 'ge.467', side: 'ge', hex: 'uG3', tags: { broken: true, dm: true, disrupted: true } },
];

const game = () => makeEngine({ board: 'u', scenario: { ...RU_VS_GE, turns: 3 }, modules: ASL, startPhase: 'MPh', seed: 'hw-surrender', dice: [], pieces: PIECES });
const kinds = (s: GameState) => s.decisions.map((d) => d.kind);

/** Through the first Impulse (every unit one hex forward, the German passing), then a1 into the Disrupted unit's G3. */
function intoG3(engine: Engine, state: GameState): GameState {
  let s = act(engine, state, { type: 'hw.declare', leader: 'l', units: UNITS, target: 'uI4', grain: 'a10' }).state;
  for (let i = 0; i < 40 && humanWaveState(engine.env(s))!.impulse < 2; i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    s = act(engine, s, legal.find((x) => x.type === 'hw.step' && x['kind'] === 'forward') ?? legal.find((x) => x.type === 'defPass') ?? legal[0]!).state;
  }
  expect(engine.legalActions(s, 'ru', ['hw.step']).some((x) => x['unit'] === 'a1' && x['to'] === 'uG3')).toBe(true);
  return act(engine, s, { type: 'hw.step', unit: 'a1', to: 'uG3', kind: 'forward' }).state;
}

/** Ends phases (passing every interrupt, accepting any surrender) until `phase` of `attacker`'s Player Turn. */
function until(engine: Engine, s0: GameState, phase: string, attacker: string) {
  let s = s0;
  for (let i = 0; i < 600 && !(s.phase === phase && s.attacker === attacker); i++) {
    const d = engine.currentDecision(s)!;
    const legal = engine.legalActions(s, d.owner);
    const pick =
      legal.find((x) => x.type === 'surrender.accept') ??
      legal.find((x) => x.type === 'hw.step') ??
      legal.find((x) => x.type === 'tpbf.fire') ??
      legal.find((x) => x.type === 'defPass') ??
      legal.find((x) => x.type === 'move.end') ??
      legal.find((x) => x.type === 'endPhase') ??
      legal.find((x) => x.type === 'cc.announced') ??
      legal.find((x) => x.type === 'rally.done' || x.type === 'rout.volBreakDone' || x.type === 'advance.done') ??
      legal.find((x) => !x.type.startsWith('fire') && !x.type.startsWith('move') && !x.type.startsWith('advance.') && !x.type.startsWith('rout.volBreak') && x.type !== 'defFire') ??
      legal[0]!;
    s = act(engine, s, pick).state;
  }
  expect(s.phase).toBe(phase);
  return s;
}

describe('A19.12 surrender during a Human Wave', () => {
  it('a HW Unit entering a Disrupted unit\'s Location: the surrender is the decision now, above the Wave\'s next one, and the Wave goes on after it', () => {
    const { engine, state } = game();
    const s = intoG3(engine, state);
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'asl.surrender', owner: 'ru' });
    // One phase decision beneath it: the Wave's (no second one pushed above the surrender).
    expect(kinds(s)).toEqual(['phase', 'asl.surrender']);
    const t = act(engine, s, { type: 'surrender.accept', to: 'a1', units: ['d'] }).state;
    expect(t.pieces['d']!.loc).toMatchObject({ kind: 'guarded' });
    expect(kinds(t)).toEqual(['phase']);
    expect(engine.legalActions(t, 'ru', ['hw.step']).length).toBeGreaterThan(0);
  });

  it('across turns: the Wave and its prisoner through the German Player Turn into the next Russian MPh, no decision left over, the units move', () => {
    const { engine, state } = game();
    let s = until(engine, intoG3(engine, state), 'DFPh', 'ru');
    expect(humanWaveState(engine.env(s))).toBeUndefined();
    expect(kinds(s)).toEqual(['phase']);
    s = until(engine, s, 'RPh', 'ge');
    expect(s.pieces['d']!.loc).toMatchObject({ kind: 'guarded' });
    s = until(engine, s, 'MPh', 'ru');
    expect(kinds(s)).toEqual(['phase']);
    const movers = CHAIN.map((p) => p.id).filter((u) => s.pieces[u]!.loc.kind === 'hex' && !s.pieces[u]!.tags['broken']);
    expect(movers.length).toBeGreaterThan(0);
    for (const u of movers) expect(s.pieces[u]!.tags['humanWave']).toBeUndefined();
    const starts = engine.legalActions(s, 'ru').filter((x) => x.type === 'move.start');
    expect(starts.length).toBeGreaterThan(0);
  });
});
