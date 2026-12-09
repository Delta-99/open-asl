import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_CA, CZ_CLAIM, CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, czAt, fortCounters, piecesModule, redactState, shotOutlook, sideToward, statics, turnModule, type FortPlacement, type HexTerrainSpec, type OrdnanceShot } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView } from './helpers';

/*
 * Firing at a 5/8" "?" stack (ASLRB C3.31, A12.2, A12.11; Q&A [K33] to A12.11 & D4.2). "The VTT can be selected only when
 * firing at a specific vehicle (even if HIP/concealed)": the firer cannot know what a 5/8" "?" holds, so the Vehicle Target
 * Type may be declared at any 5/8" stack. A hit on a 5/8" Dummy stack removes it; a hit on a stack holding no vehicle (a Gun)
 * affects nothing, and says only that no vehicle was hit; a concealed vehicle's Target Size stays secret unless it decides the
 * shot (A12.2). Hull Down: the question is put on what the board shows (a wall hexside between the firer and the stack),
 * and only a real vehicle may answer HD ("May a 5/8 inch Dummy stack claim Hull Down ...? No").
 *
 * Board u, Open Ground but for what is set here; the Russian T-34 M43 in uN3 fires at the German 5/8" stack in uN6, past the
 * roadblock on the N5-N6 hexside when one is placed.
 */
const testModule: RuleModule = {
  id: 'test.cz58Fire',
  install(r) {
    r.action<Action & { fortSide: string; counters: FortPlacement[] }>({
      type: 'test.fortPlace',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        const n = fortCounters(ctx).length;
        ctx.emit('asl.fort.placed', { side: a.fortSide, counters: a.counters.map((c, i) => ({ ...c, id: `${a.fortSide}.fort${n + i + 1}`, side: a.fortSide })) });
      },
    });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testModule];
type Kind = 'tank' | 'dummy' | 'dummyGun' | 'gun';
const q5 = (id: string, hex: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: CZ5_DEF_ID, side: 'ge', hex, tags });
/** The German 5/8" stack of height 3 in `hex`: a concealed PzKpfw IVF2, a Dummy stack claiming a vehicle or an Emplaced Gun, or a crew with an unemplaced Gun. */
const stack = (kind: Kind, hex = 'uN6'): PieceSpec[] => {
  const claim = (c: string) => ({ [CZ_CLAIM]: c, [CZ_CA]: 3 });
  if (kind === 'tank') return [q5('d1', hex), q5('d2', hex), { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex, tags: { vca: 3, ca: 3, concealed: true } }];
  if (kind === 'gun') return [q5('d1', hex), { id: 'c1', def: 'ge.228c', side: 'ge', hex, tags: { concealed: true } }, { id: 'g1', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 3, concealed: true } }];
  return ['d1', 'd2', 'd3'].map((id) => q5(id, hex, claim(kind === 'dummy' ? 'vehicle' : 'gun')));
};
const FIRER: PieceSpec = { id: 't34', def: 'ru.T34M43', side: 'ru', hex: 'uN3', tags: { vca: 3, ca: 3 } };
const FAR: PieceSpec[] = [{ id: 'gfar', def: 'ge.467', side: 'ge', hex: 'uGG1', tags: { broken: true } }];
function bed(kind: Kind, opts: { dice?: number[]; wall?: boolean } = {}) {
  const scenario = { firstSide: 'ru', date: '20 August 1942', month: 8, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }], forces: [] };
  const terrain: Record<string, HexTerrainSpec> = opts.wall ? { uN5: { terrain: 'open', features: ['road:dirt'] }, uN6: { terrain: 'woods', features: ['road:dirt'] } } : { uN6: { terrain: 'woods' } };
  const g = makeEngine({ board: 'u', terrain, ...(opts.wall ? { roadHexsides: [['uN5', 'uN6']] } : {}), scenario: scenario as never, modules: ASL, pieces: [...stack(kind), FIRER, ...FAR], startPhase: 'PFPh', dice: opts.dice ?? [], counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF } });
  let s = g.state;
  if (opts.wall) s = act(g.engine, s, { type: 'test.fortPlace', fortSide: 'ge', counters: [{ kind: 'roadblock', hex: 'uN5', hidden: false, hexside: sideToward(statics(g.engine.env(s)).map, 'uN5', 'uN6')! }] as FortPlacement[] }).state;
  return { engine: g.engine, state: s };
}
const vtt = (targetType = 'VTT') => ({ type: 'fire.ordnance', shot: { weapon: 't34', target: 'uN6', targetType } });
const removed = (events: LoggedEvent[]) => events.filter((e) => e.type === 'asl.cz.dummyRemoved').map((e) => (e.payload as { reason: string }).reason);
const shotEvent = (events: LoggedEvent[]) => events.find((e) => e.type === 'sk2.ordnance.shot')?.payload as { outcome: string; explain: { id: string }[] };

describe('C3.31, A12.11: the Vehicle Target Type at any 5/8" "?" stack', () => {
  it('declared alike at a concealed AFV, a 5/8" Dummy stack claiming a vehicle or a Gun, and a concealed crew with its Gun', () => {
    for (const kind of ['tank', 'dummy', 'dummyGun', 'gun'] as Kind[]) {
      const { engine, state } = bed(kind);
      const d = engine.currentDecision(state)!;
      expect(engine.validate(state, { ...vtt(), side: 'ru', decisionId: d.id } as Action), kind).toBeNull();
      // The Russian's own legal list lists it at each, from his view of the stack alone.
      expect(engine.legalActions(state, 'ru').some((a) => a.type === 'fire.ordnance' && (a['shot'] as { targetType: string; target: string }).targetType === 'VTT' && (a['shot'] as { target: string }).target === 'uN6'), kind).toBe(true);
    }
  });

  it('a hit removes a Dummy stack, whatever it claims; a Gun beneath is not harmed (no vehicle hit); a concealed AFV loses its "?"', () => {
    const hit = [2, 3, 6, 6, 6, 6];
    const run = (kind: Kind) => {
      const { engine, state } = bed(kind, { dice: hit });
      return { engine, t: act(engine, state, vtt() as never) };
    };
    for (const kind of ['dummy', 'dummyGun'] as Kind[]) {
      const { engine, t } = run(kind);
      expect(shotEvent(t.events as LoggedEvent[]).outcome, kind).toBe('hit');
      expect(removed(t.events as LoggedEvent[]), kind).toEqual(['hit']);
      expect(czAt(engine.env(t.state), 'uN6', 'ge'), kind).toHaveLength(0);
    }
    const gun = run('gun');
    expect((gun.t.events as LoggedEvent[]).some((e) => e.type === 'asl.cz.noVehicle')).toBe(true);
    expect(gun.t.state.pieces['c1']!.tags['concealed']).toBe(true);
    expect((gun.t.events as LoggedEvent[]).some((e) => e.type === 'sk3.toKill')).toBe(false);
    const tank = run('tank');
    expect(tank.t.state.pieces['pz']?.tags['concealed']).toBeUndefined();
    expect((tank.t.events as LoggedEvent[]).some((e) => e.type === 'sk3.toKill')).toBe(true);
  });

  it('an Area Target Type hit removes a 5/8" Dummy stack too (Q&A [K33] to A12.11 & D4.2: "any hit")', () => {
    const { engine, state } = bed('dummyGun', { dice: [1, 2, 6, 6, 6, 6] });
    const t = act(engine, state, vtt('ATT') as never);
    expect(shotEvent(t.events as LoggedEvent[]).outcome).toBe('hit');
    expect(removed(t.events as LoggedEvent[])).toEqual(['hit']);
  });

  it('a miss reads the same to the Russian and a spectator at an AFV of Small Target Size and at a Dummy stack: the size is secret (A12.2)', () => {
    const miss = [6, 5, 6, 6];
    const small = (kind: Kind) => {
      const { engine, state } = bed(kind, { dice: miss });
      // The concealed AFV is a PSW 234/1 (Small Target Size, +1 To Hit) for this one.
      const s = kind === 'tank' ? { ...state, pieces: { ...state.pieces, pz: { ...state.pieces['pz']!, defId: 'ge.psw2341' } } } : state;
      const t = act(engine, s, vtt() as never);
      return { engine, s, t };
    };
    const a = small('tank');
    const b = small('dummy');
    // The Russian seat and a spectator: the whole stream, raw, and the views before and after.
    const view = (x: typeof a) => ['ru', null].map((v) => seatStream(x.engine, x.s, x.t.events as LoggedEvent[], v) + seatView(x.engine, x.s, v) + seatView(x.engine, x.t.state, v)).join('\n');
    expect(shotEvent(a.t.events as LoggedEvent[]).outcome).toBe('miss');
    expect(view(a)).toBe(view(b));
    expect(shotEvent(a.t.events as LoggedEvent[]).explain.some((x) => x.id === 'sk3.th.vehicleSize')).toBe(false);
  });
});

describe('C6.1 Case J at a 5/8" "?" stack that moved as a vehicle: the shot\'s preview reads what the shot applies', () => {
  it('a concealed AFV and a 5/8" Dummy stack that moved: +2 in the Russian\'s preview from his view, as the shot applies; none for one that did not move', () => {
    const shot = { weapon: 't34', target: 'uN6', targetType: 'VTT' } as OrdnanceShot;
    const drm = (kind: Kind, moved: boolean) => {
      const { engine, state } = bed(kind);
      const mover = kind === 'tank' ? 'pz' : 'd1';
      const s = moved ? { ...state, pieces: { ...state.pieces, [mover]: { ...state.pieces[mover]!, tags: { ...state.pieces[mover]!.tags, movingTarget: true } } } } : state;
      const preview = shotOutlook(engine.env(redactState(engine, s, 'ru')), shot, 'prep', 'ru');
      const applied = shotOutlook(engine.env(s), shot, 'prep', 'ru');
      return { preview: preview.parts.filter((x) => /moving|Motion/.test(x)), drm: preview.drm, applied: applied.parts.filter((x) => /moving|Motion/.test(x)) };
    };
    for (const kind of ['tank', 'dummy'] as Kind[]) {
      const moved = drm(kind, true);
      expect(moved.applied, kind).toEqual(['+2 moving vehicle']);
      expect(moved.preview, kind).toEqual(moved.applied);
      expect(drm(kind, false).preview, kind).toEqual([]);
    }
    // The preview reads the same at either: nothing in it tells a Dummy stack from a real AFV.
    expect(drm('tank', true).drm).toBe(drm('dummy', true).drm);
  });
});

describe('D4.2, B9.36 with A12.11: Hull Down behind a wall, asked of every 5/8" stack there', () => {
  it('the question is put alike; only a real AFV may answer Hull Down; a Dummy stack or a Gun answers with the in-hex TEM', () => {
    const asked = (kind: Kind) => {
      const { engine, state } = bed(kind, { wall: true });
      const t = act(engine, state, vtt() as never);
      return { engine, s: t.state, d: engine.currentDecision(t.state)! };
    };
    const tank = asked('tank');
    expect(tank.d).toMatchObject({ kind: 'hdChoice', owner: 'ge', data: { kind: 'wall' } });
    expect(tank.engine.legalActions(tank.s, 'ge').map((a) => a['choice'])).toEqual(['hd', 'tem']);
    // The Russian's view of the question is the same for each: the stack's contents never reach it.
    const ruView = (x: ReturnType<typeof asked>) => JSON.stringify(redactState(x.engine, x.s, 'ru').decisions.map(({ id: _i, ...d }) => d));
    for (const kind of ['dummy', 'dummyGun', 'gun'] as Kind[]) {
      const x = asked(kind);
      expect(x.d, kind).toMatchObject({ kind: 'hdChoice', owner: 'ge', data: { kind: 'wall' } });
      expect(x.engine.legalActions(x.s, 'ge').map((a) => a['choice']), kind).toEqual(['tem']);
      expect(x.engine.validate(x.s, { type: 'hd.choose', choice: 'hd', side: 'ge', decisionId: x.d.id } as Action), kind).toMatch(kind === 'gun' ? /Only a vehicle may claim Hull Down/ : /Dummy stack may not claim Hull Down/);
      expect(ruView(x), kind).toBe(ruView(tank));
    }
  });
});

void (null as unknown as Engine);
void (null as unknown as GameState);
