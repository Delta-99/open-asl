import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { TB_ON_EXT, WOODS_PARTIAL_EXT, aslCoreModules, moveState, piecesModule, playerTurnLeftovers, trailBreaksAt, turnModule, type HexTerrainSpec } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Woods Trail Breaks (ASLRB B13.421, B13.4211, B13.4212). The ground: board u's names, all Open Ground but for woods in uK4
 * (and uL4 / uJ4 where a test says), so a vehicle drives uK5 -> uK4 -> uK3 straight through.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const SCENARIO = { firstSide: 'ru', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
const WOODS: Record<string, HexTerrainSpec> = { uK4: { terrain: 'woods' } };

function bed(opts: { pieces?: PieceSpec[]; terrain?: Record<string, HexTerrainSpec>; vca?: number; roads?: [string, string][] } = {}) {
  return makeEngine({
    board: 'u',
    terrain: { ...WOODS, ...opts.terrain },
    scenario: SCENARIO as never,
    modules: ASL,
    startPhase: 'MPh',
    ...(opts.roads ? { roadHexsides: opts.roads } : {}),
    pieces: opts.pieces ?? [
      { id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: opts.vca ?? 0, ca: opts.vca ?? 0 } },
      { id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: opts.vca ?? 0, ca: opts.vca ?? 0 } },
      { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' },
    ],
  });
}

const pass = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.owner === 'ge' && engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};
const refusal = (engine: Engine, s: GameState, a: object) => engine.validate(s, { ...a, side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id } as never);
const left = (engine: Engine, s: GameState, id: string) => {
  const ms = moveState(engine.env(s))!;
  return ms.allowance[id]! - ms.spent[id]!;
};

/** The VCA from which a tank in uK5 moves straight into uK4. */
const VCA = (() => {
  for (let vca = 0; vca < 6; vca++) {
    const { engine, state } = bed({ vca });
    const s = pass(engine, act(engine, state, { type: 'vmove.start', vehicle: 'v' }).state);
    if (refusal(engine, s, { type: 'move.step', to: 'uK4' }) === null) return vca;
  }
  throw new Error('no VCA');
})();

const start = (engine: Engine, s: GameState, id: string) => pass(engine, act(engine, s, { type: 'vmove.start', vehicle: id }).state);
const step = (engine: Engine, s: GameState, to: string, dice?: number[]) => {
  if (dice) engine.forceDice(...dice);
  const r = act(engine, s, { type: 'move.step', to });
  return { ...r, state: pass(engine, r.state) };
};
/** Stop the moving vehicle (1 MP) and end its move. */
const finish = (engine: Engine, s: GameState) => {
  let t = s;
  for (const type of ['vmove.stop', 'vmove.end', 'move.end']) {
    if (moveState(engine.env(t)) && refusal(engine, t, { type }) === null) t = pass(engine, act(engine, t, { type }).state);
  }
  return t;
};

/** The first tank drives through the woods: uK5 -> uK4 -> uK3, its move over. */
function through(dice: number[] = [1, 1]) {
  const { engine, state } = bed({ vca: VCA });
  let s = start(engine, state, 'v');
  const into = step(engine, s, 'uK4', dice);
  s = into.state;
  if (s.pieces['v']!.tags['bog'] !== undefined) return { engine, into, out: into, s: finish(engine, s) };
  const out = step(engine, s, 'uK3');
  return { engine, into, out, s: finish(engine, out.state) };
}

describe('B13.421: a fully-tracked AFV makes a Trail Break through woods', () => {
  it('a partial TB on entry once its Bog Check passes, a full TB across the two hexsides when it leaves by another', () => {
    const { into, out, s } = through();
    expect(into.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(true);
    const partial = (into.state.ext[WOODS_PARTIAL_EXT] as Record<string, { side: number; vehicle: string }[]>)['uK4'];
    expect(partial).toHaveLength(1);
    expect(partial![0]).toMatchObject({ vehicle: 'v' });
    expect(out.events.find((e) => e.type === 'asl.woodsTb.made')?.payload).toMatchObject({ hex: 'uK4', vehicle: 'v' });
    expect(s.ext[WOODS_PARTIAL_EXT]).toBeUndefined();
    const tbs = trailBreaksAt({ state: s } as never, 'uK4');
    expect(tbs).toHaveLength(1);
    expect(tbs[0]).toContain(partial![0]!.side);
  });

  it('a vehicle that bogs entering leaves no partial TB (Q&A to B13.4211)', () => {
    const { into } = through([6, 6]);
    expect(into.events.find((e) => e.type === 'sk3.vehicle.bog')?.payload).toMatchObject({ bogged: true });
    expect(into.state.ext[WOODS_PARTIAL_EXT]).toBeUndefined();
  });

  it('a second fully-tracked AFV follows the TB at half its MP with no Bog Check, and leaves along it with none', () => {
    const { engine, s: s0 } = through();
    let s = start(engine, s0, 'w');
    const before = left(engine, s, 'w');
    const into = step(engine, s, 'uK4');
    expect(into.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(false);
    expect(before - left(engine, into.state, 'w')).toBe(8);
    expect((into.state.ext[TB_ON_EXT] as Record<string, unknown>)['w']).toMatchObject({ hex: 'uK4' });
    // It makes no partial TB of its own.
    expect(into.state.ext[WOODS_PARTIAL_EXT]).toBeUndefined();
    s = into.state;
    const out = step(engine, s, 'uK3');
    expect(out.events.some((e) => e.type === 'sk3.vehicle.bog' || e.type === 'asl.woodsTb.exitBog')).toBe(false);
    expect(out.state.pieces['w']!.loc).toMatchObject({ hex: 'uK3' });
    expect((out.state.ext[TB_ON_EXT] as Record<string, unknown> | undefined)?.['w']).toBeUndefined();
  });

  it('entering along the TB and leaving off it: a Bog DR first, in the woods hex (as an entry at half MP)', () => {
    const { engine, s: s0 } = through();
    let s = start(engine, s0, 'w');
    s = step(engine, s, 'uK4').state;
    // Turn toward a hex beside uK4 that the TB does not cross.
    const tb = trailBreaksAt(engine.env(s), 'uK4')[0]!;
    let target: string | null = null;
    for (const to of ['uJ4', 'uL4', 'uJ3', 'uL3', 'uJ5', 'uL5']) {
      for (let vca = 0; vca < 6 && !target; vca++) {
        if (refusal(engine, s, { type: 'vmove.turn', vca }) !== null) continue;
        const d = Math.abs(vca - VCA);
        engine.forceDice(...Array(2 * Math.min(d, 6 - d)).fill(1));
        const t = pass(engine, act(engine, s, { type: 'vmove.turn', vca }).state);
        if (refusal(engine, t, { type: 'move.step', to }) === null) {
          s = t;
          target = to;
        }
      }
      if (target) break;
    }
    expect(target).not.toBeNull();
    const out = step(engine, s, target!, [6, 6]);
    expect(out.events.find((e) => e.type === 'asl.woodsTb.exitBog')?.payload).toMatchObject({ vehicle: 'w', hex: 'uK4', to: target });
    expect(out.events.find((e) => e.type === 'sk3.vehicle.bog')?.payload).toMatchObject({ vehicle: 'w', hex: 'uK4', why: 'exit', bogged: true });
    expect(out.state.pieces['w']!.loc).toMatchObject({ hex: 'uK4' });
    // B13.4211: bogged (Immobile) on the TB, it removes that TB.
    expect(trailBreaksAt(engine.env(out.state), 'uK4').some((t) => t[0] === tb[0] && t[1] === tb[1])).toBe(false);
    expect(out.events.find((e) => e.type === 'asl.woodsTb.removed')?.payload).toMatchObject({ hex: 'uK4' });
  });

  it('a partial TB serves no second AFV: it checks for Bog and places its own (Q&A to B13.421)', () => {
    const { engine, state } = bed({ vca: VCA });
    let s = start(engine, state, 'v');
    s = step(engine, s, 'uK4', [1, 1]).state;
    s = finish(engine, s);
    s = start(engine, s, 'w');
    const into = step(engine, s, 'uK4', [1, 1]);
    expect(into.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(true);
    expect((into.state.ext[WOODS_PARTIAL_EXT] as Record<string, unknown[]>)['uK4']).toHaveLength(2);
  });

  it('turning back over its own partial TB removes it (Q&A to B13.421-.4211)', () => {
    const { engine, state } = bed({ vca: VCA, pieces: [{ id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: VCA, ca: VCA } }, { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' }] });
    let s = start(engine, state, 'v');
    s = step(engine, s, 'uK4', [1, 1]).state;
    engine.forceDice(1, 1, 1, 1, 1, 1);
    s = pass(engine, act(engine, s, { type: 'vmove.turn', vca: (VCA + 3) % 6 }).state);
    const out = step(engine, s, 'uK5');
    expect(out.state.pieces['v']!.loc).toMatchObject({ hex: 'uK5' });
    expect(out.state.ext[WOODS_PARTIAL_EXT]).toBeUndefined();
    expect(trailBreaksAt(engine.env(out.state), 'uK4')).toEqual([]);
  });

  it('a halftrack never makes or uses a TB: it checks for Bog along one and leaves none', () => {
    const { engine, state } = bed({
      vca: VCA,
      pieces: [
        { id: 'v', def: 'ru.T34M43', side: 'ru', hex: 'uK5', tags: { vca: VCA, ca: VCA } },
        { id: 'h', def: 'ge.spw2511', side: 'ru', hex: 'uK5', tags: { vca: VCA, ca: VCA } },
        { id: 'far', def: 'ge.467', side: 'ge', hex: 'uY10' },
      ],
    });
    let s = start(engine, state, 'v');
    s = step(engine, s, 'uK4', [1, 1]).state;
    s = finish(engine, step(engine, s, 'uK3').state);
    expect(trailBreaksAt(engine.env(s), 'uK4')).toHaveLength(1);
    s = start(engine, s, 'h');
    const into = step(engine, s, 'uK4', [1, 1]);
    expect(into.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(true);
    expect(into.state.ext[WOODS_PARTIAL_EXT]).toBeUndefined();
    expect((into.state.ext[TB_ON_EXT] as Record<string, unknown> | undefined)?.['h']).toBeUndefined();
  });
});

describe('B13.4212: Infantry along a woods TB', () => {
  it('enter for 1½ MF and take the -1 Defensive First Fire mark; the step may decline it', () => {
    const { engine, s: s0 } = through();
    const t = { ...s0, pieces: { ...s0.pieces, q: { id: 'q', defId: 'ru.447', side: 'ru', loc: { kind: 'hex', hex: 'uK5' }, tags: {} } } } as GameState;
    let s = act(engine, t, { type: 'move.start', units: ['q'] } as never).state;
    s = pass(engine, s);
    const variants = engine.legalActions(s, 'ru').filter((a) => a.type === 'move.step' && (a as { to?: string }).to === 'uK4');
    expect(variants.some((a) => (a as { noTb?: boolean }).noTb)).toBe(true);
    const r = act(engine, s, { type: 'move.step', to: 'uK4' });
    const ms = moveState(engine.env(r.state))!;
    expect(ms.spent['q']).toBe(1.5);
    expect(ms.tb).toBe(true);
  });
});

describe('B13.421 into the next Player Turn', () => {
  it('the TB stays; next turn the second tank drives along it with no Bog Check and nothing is left over', () => {
    const { engine, s: s0 } = through();
    let s = playTo(engine, s0, 'ge', 'MPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    s = playTo(engine, s, 'ru', 'MPh');
    expect(trailBreaksAt(engine.env(s), 'uK4')).toHaveLength(1);
    s = start(engine, s, 'w');
    const into = step(engine, s, 'uK4');
    expect(into.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(false);
    const out = step(engine, into.state, 'uK3');
    expect(out.state.pieces['w']!.loc).toMatchObject({ hex: 'uK3' });
  });
});

describe('B13.421: a Woods-Road hex', () => {
  it('a vehicle that came in along the road checks for Bog leaving across a non-road hexside', () => {
    const terrain = { uK4: { terrain: 'woods', features: ['woods-road'] } as HexTerrainSpec };
    const { engine, state } = bed({ vca: VCA, terrain, roads: [['uK5', 'uK4']] });
    let s = start(engine, state, 'v');
    const into = step(engine, s, 'uK4');
    expect(into.events.some((e) => e.type === 'sk3.vehicle.bog')).toBe(false);
    s = into.state;
    const out = step(engine, s, 'uK3', [1, 1]);
    expect(out.events.find((e) => e.type === 'sk3.vehicle.bog')?.payload).toMatchObject({ why: 'exit', hex: 'uK4' });
    expect(out.state.pieces['v']!.loc).toMatchObject({ hex: 'uK3' });
  });
});
