import { describe, expect, it } from 'vitest';
import type { Engine, GameState, RuleModule } from '@asl/engine';
import { VBM, aslCoreModules, piecesModule, playerTurnLeftovers, turnModule, vbmOf, vbmSetupOptions, type HexTerrainSpec, type ScenarioDef, type SetupAction } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine } from '../fixtures';

/*
 * A vehicle set up in Bypass (Q&A to A2.9 & D2.34: "May vehicles setup in bypass? A. Yes."): along a hexside of a woods or
 * building hex of its setup area, its CAFP one end of it and its VCA along the hexside toward that end, under every rule
 * that would let a VBM step leave it there (D2.31, D2.3 clearance, C10.1 towing). A PSW 234/1 sets up in woods uE4 on
 * board u, Open Ground all round.
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules];
const MAP: Record<string, HexTerrainSpec> = Object.fromEntries('ABCDEFGHI'.split('').flatMap((c) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [`u${c}${n}`, { terrain: 'open' }])));
MAP['uE4'] = { terrain: 'woods' };

const bed = (terrain: Record<string, HexTerrainSpec> = {}) =>
  makeEngine({
    board: 'u',
    terrain: { ...MAP, ...terrain },
    scenario: {
      firstSide: 'ge',
      ruleset: 'full-asl',
      sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }],
      forces: [{ id: 'ge', side: 'ge', units: [{ def: 'ge.psw2341', count: 1 }], setup: { kind: 'area', description: 'test', hexes: ['uE4', 'uE5'] } }],
    } as Partial<ScenarioDef> as never,
    modules: ASL,
    startPhase: 'setup',
    dice: Array(400).fill(3),
    pieces: [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uI10' }],
  }) as { engine: Engine; state: GameState };
const vehicleId = (s: GameState) => Object.values(s.pieces).find((p) => p.defId === 'ge.psw2341')!.id;
const place = (s: GameState, hex: string, vehicles: Record<string, unknown>): SetupAction => ({ type: 'setup.place', placements: { [vehicleId(s)]: hex }, vehicles: { [vehicleId(s)]: vehicles } }) as unknown as SetupAction;
const why = (engine: Engine, s: GameState, a: SetupAction) => engine.env(s).query('setup.illegal', { side: 'ge', todo: Object.keys(a.placements), action: a }, null);

describe('Q&A to A2.9 & D2.34: setting up in Bypass', () => {
  it('each hexside of a woods hex twice, one per heading; the VCA must lie along it toward the CAFP; not in Open Ground or where the art closes it', () => {
    const { engine, state } = bed();
    const v = state.pieces[vehicleId(state)]!;
    const opts = vbmSetupOptions(engine.env(state), v, 'uE4');
    expect(opts).toHaveLength(12);
    expect(opts.every((o) => o.refusal === null)).toBe(true);
    const o = opts.find((x) => x.pos.side === 0 && x.pos.cafp === 1)!;
    expect(why(engine, state, place(state, 'uE4', { vca: o.vca, bypass: { side: 0, cafp: 1 } }))).toBeNull();
    expect(why(engine, state, place(state, 'uE4', { vca: (o.vca + 1) % 6, bypass: { side: 0, cafp: 1 } }))).toMatch(/VCA lies along its hexside/);
    expect(why(engine, state, place(state, 'uE4', { vca: o.vca, bypass: { side: 0, cafp: 3 } }))).toMatch(/CAFP one end/);
    expect(why(engine, state, place(state, 'uE5', { vca: o.vca, bypass: { side: 0, cafp: 1 } }))).toMatch(/woods and building/);
    const closed = bed({ uE4: { terrain: 'woods', vbmBlocked: [0] } });
    expect(why(closed.engine, closed.state, place(closed.state, 'uE4', { vca: o.vca, bypass: { side: 0, cafp: 1 } }))).toMatch(/counter's edge/);
    expect(vbmSetupOptions(closed.engine.env(closed.state), v, 'uE4').filter((x) => x.refusal).map((x) => x.pos.side)).toEqual([0, 0]);
  });

  it('starts at its CAFP and keeps it into its first MPh, then drives out to the hex ahead outright and the Bypass is over', () => {
    const { engine, state } = bed();
    const id = vehicleId(state);
    const o = vbmSetupOptions(engine.env(state), state.pieces[id]!, 'uE4').find((x) => x.pos.side === 0 && x.pos.cafp === 1)!;
    let s = act(engine, state, place(state, 'uE4', { vca: o.vca, bypass: { side: 0, cafp: 1 } }) as never).state;
    expect(s.pieces[id]!.tags[VBM]).toBe('uE4:0:1');
    expect(s.pieces[id]!.tags['vca']).toBe(o.vca);
    for (let i = 0; i < 200 && !(s.phase === 'MPh' && s.attacker === 'ge' && engine.currentDecision(s)?.kind === 'phase'); i++) {
      const d = engine.currentDecision(s)!;
      const l = engine.legalActions(s, d.owner);
      s = act(engine, s, l.find((x) => x.type === 'setup.place') ?? l.find((x) => x.type === 'defPass') ?? l.find((x) => x.type === 'endPhase') ?? l[0]!).state;
    }
    expect(s.phase).toBe('MPh');
    expect(vbmOf(s, s.pieces[id])).toEqual({ hex: 'uE4', side: 0, cafp: 1 });
    const dff = (t: GameState) => {
      for (let d = engine.currentDecision(t); d?.kind === 'firstFire'; d = engine.currentDecision(t)) t = act(engine, t, { type: 'defPass', side: d.owner } as never).state;
      return t;
    };
    s = dff(act(engine, s, { type: 'vmove.start', vehicle: id }).state);
    const out = engine.legalActions(s, 'ge').filter((a) => a.type === 'move.step' && !a['bypass']).map((a) => a['to'] as string);
    expect(out).toHaveLength(1);
    s = dff(act(engine, s, { type: 'move.step', to: out[0]! }).state);
    expect(s.pieces[id]!.loc).toMatchObject({ hex: out[0] });
    expect(s.pieces[id]!.tags[VBM]).toBeUndefined();
    expect(playerTurnLeftovers(s).filter((x) => x.includes(VBM))).toEqual([]);
  });
});
