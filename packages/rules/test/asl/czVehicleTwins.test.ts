import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, LoggedEvent, RuleModule } from '@asl/engine';
import { CZ5_DEF, CZ5_DEF_ID, CZ_DEF, CZ_DEF_ID, aslConcealmentModules, aslCoreModules, nearestSpine, piecesModule, statics, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { shotOutlook, sk3CoreModules } from '../../src/sk3';
import { makeEngine, type PieceSpec } from '../fixtures';
import { seatStream, seatView, testFire } from './helpers';

/*
 * Non-interference twins for the vehicle row (A12.2, A12.11; A12.1 footnote 18): a 5/8" "?" stack of one height holding a
 * concealed AFV, a crew with its unemplaced Gun, or a 5/8" Dummy stack claiming a vehicle or a Gun reads the same to the
 * other seat (snapshot, legal list, every probe's refusal); and a concealed AFV's BU/CE status and TCA are its owner's until
 * it loses its "?" ("The BU, CE, TCA, HD status of a concealed vehicle may be secretly recorded ... but must be revealed when
 * the vehicle is unconcealed").
 */
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, ...aslConcealmentModules, testFire];
const q = (id: string, tags: PieceSpec['tags'] = {}): PieceSpec => ({ id, def: CZ5_DEF_ID, side: 'ge', hex: 'zK5', tags });
const STACKS: Record<string, PieceSpec[]> = {
  AFV: [q('qa'), q('qb'), { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'zK5', tags: { vca: 2, ca: 2, concealed: true } }],
  'unemplaced Gun': [q('qa'), { id: 'c1', def: 'ge.228c', side: 'ge', hex: 'zK5', tags: { concealed: true } }, { id: 'g1', def: 'ge.AT75L', side: 'ge', heldBy: 'c1', tags: { ca: 2, concealed: true } }],
  'Dummy claiming a vehicle': [q('qa', { czClaim: 'vehicle', czCa: 2 }), q('qb', { czClaim: 'vehicle', czCa: 2 }), q('qc', { czClaim: 'vehicle', czCa: 2 })],
  'Dummy claiming a Gun': [q('qa', { czClaim: 'gun', czCa: 2 }), q('qb', { czClaim: 'gun', czCa: 2 }), q('qc', { czClaim: 'gun', czCa: 2 })],
};
const RUSSIANS: PieceSpec[] = [
  { id: 'r1', def: 'br.457', side: 'br', hex: 'zK8' },
  { id: 'r2', def: 'br.457', side: 'br', hex: 'zM8' },
  { id: 'c9', def: 'br.228c', side: 'br', hex: 'zL8' },
  { id: 'at', def: 'br.AT57L', side: 'br', heldBy: 'c9', tags: { ca: 0 } },
];
const bed = (ge: PieceSpec[], phase: string, first: string) =>
  makeEngine({
    board: 'z',
    scenario: { firstSide: first === 'ru' ? 'br' : first, date: '20 August 1942', month: 8, sides: [{ side: 'br', name: 'British', nationality: 'br', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
    modules: ASL,
    startPhase: phase,
    counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
    terrain: { zK5: { terrain: 'woods' }, zK2: { terrain: 'woods' }, zL2: { terrain: 'woods' }, zJ2: { terrain: 'woods' } },
    pieces: [...ge, ...RUSSIANS],
    seed: 'twins',
  });
const PUBLIC = new Set(['sk4.concealment.lost', 'asl.cz.dummyRemoved', 'asl.cz.shown', 'sk4.concealment.bounce', 'sk2.hip.unitRevealed', 'asl.cz.paatc', 'dice.rolled', 'asl.cz.noVehicle']);
const legalOf = (engine: Engine, s: GameState) => JSON.stringify(engine.currentDecision(s)?.owner === 'br' ? engine.legalActions(s, 'br').map(({ decisionId: _d, ...a }) => a) : []);
/** The British seat and a spectator: neither may tell what is beneath. */
const VIEWERS = ['br', null] as const;
const view = (engine: Engine, s: GameState) => VIEWERS.map((v) => seatView(engine, s, v)).join('\n');
const stream = (e: Engine, s: GameState, events: LoggedEvent[]) => VIEWERS.map((v) => seatStream(e, s, events, v)).join('\n');

describe('5/8" "?" twins: the British seat and a spectator cannot tell what is beneath', () => {
  it('an AFV, a crew with an unemplaced Gun, and 5/8" Dummy stacks of the same height and CA: same view, legal list and refusals', () => {
    const beds = Object.entries(STACKS).map(([name, ge]) => ({ name, ...bed(ge, 'PFPh', 'ru') }));
    const probes: Omit<Action, 'side' | 'decisionId'>[] = [
      { type: 'test.fire', decl: { units: ['r1'], sw: [], target: 'zK5' }, mode: 'prep' } as never,
      { type: 'fire.ordnance', shot: { weapon: 'at', target: 'zK5', targetType: 'VTT', ca: 0 } } as never,
      { type: 'fire.ordnance', shot: { weapon: 'at', target: 'zK5', targetType: 'ITT', ca: 0 } } as never,
      { type: 'fire.ordnance', shot: { weapon: 'at', target: 'zK5', targetType: 'ATT', ca: 0 } } as never,
    ];
    const [first, ...rest] = beds;
    for (const b of rest) {
      expect(view(b.engine, b.state), b.name).toBe(view(first!.engine, first!.state));
      expect(legalOf(b.engine, b.state), b.name).toBe(legalOf(first!.engine, first!.state));
      for (const p of probes) {
        const d = (x: typeof b) => ({ ...p, side: 'br', decisionId: x.engine.currentDecision(x.state)!.id }) as Action;
        expect(b.engine.validate(b.state, d(b)), `${b.name} ${p.type}`).toBe(first!.engine.validate(first!.state, d(first!)));
      }
    }
  });

  it('the shot\'s outlook (the preview a firer reads before firing) on the Vehicle, Infantry and Area Target Types: the same for all four, no To Kill, no vehicle named (C3.31, A12.2, A12.11)', () => {
    const spine = (b: ReturnType<typeof bed>) => {
      const map = statics(b.engine.env(b.state)).map;
      return nearestSpine(map.hex('zL8')!.cube, 0, map.hex('zK5')!.cube) ?? 0;
    };
    const read = (b: ReturnType<typeof bed>) =>
      JSON.stringify((['VTT', 'ITT', 'ATT'] as const).map((targetType) => shotOutlook(b.engine.env(b.state), { weapon: 'at', target: 'zK5', targetType, ca: spine(b) }, 'prep', 'br')));
    const beds = Object.entries(STACKS).map(([name, ge]) => ({ name, ...bed(ge, 'PFPh', 'ru') }));
    const first = read(beds[0]!);
    for (const b of beds.slice(1)) expect(read(b), b.name).toBe(first);
    const vtt = shotOutlook(beds[0]!.engine.env(beds[0]!.state), { weapon: 'at', target: 'zK5', targetType: 'VTT', ca: spine(beds[0]!) }, 'prep', 'br');
    expect(vtt).toMatchObject({ illegal: null, tk: null, concealedTarget: true });
    expect(vtt.parts.join(' ')).toMatch(/\+2/);
    expect(first).not.toMatch(/PzKpfw|Pz|AT75|Buttoned/);
    // A Known unit beside the "?": one To Hit DR, the units beneath hit only on a DR Case K's +2 lower (A12.13).
    const known: PieceSpec = { id: 'k1', def: 'ge.467', side: 'ge', hex: 'zK5' };
    const mixed = Object.entries(STACKS).map(([name, ge]) => ({ name, ...bed([...ge, known], 'PFPh', 'ru') }));
    const outs = mixed.map((b) => shotOutlook(b.engine.env(b.state), { weapon: 'at', target: 'zK5', targetType: 'ITT', ca: spine(b) }, 'prep', 'br'));
    for (const o of outs) expect(o).toEqual(outs[0]);
    expect(outs[0]!.caseKHitOn).toBe(outs[0]!.hitOn! - 2);
  });

  it('every probe in the British MPh and APh: a squad moving up to the stack and into it, a vehicle into it, an advance into it: the same refusals, legal lists and streams', () => {
    // The British squad r1 one hex from the stack (zK6), and a British Universal Carrier-like vehicle: the T-34 stand-in of
    // the bed is a British AT Gun, so a vehicle is added here.
    const near = (ps: PieceSpec[]) => [...ps.map((p) => (p.id === 'r1' ? { ...p, hex: 'zK6' } : p)), { id: 'v9', def: 'ru.T34M43', side: 'br', hex: 'zK7', tags: { vca: 0, ca: 0 } }];
    const beds = (phase: string) =>
      Object.entries(STACKS).map(([name, ge]) => {
        const b = makeEngine({
          board: 'z',
          scenario: { firstSide: 'br', date: '20 August 1942', month: 8, sides: [{ side: 'br', name: 'British', nationality: 'br', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] },
          modules: ASL,
          startPhase: phase,
          counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
          terrain: { zK5: { terrain: 'woods' } },
          pieces: [...ge, ...near(RUSSIANS)],
          seed: 'twins',
        });
        return { name, ...b };
      });
    for (const [phase, script] of [
      ['MPh', [{ type: 'move.start', units: ['r1'] }, { type: 'move.step', to: 'zK5' }]],
      ['MPh', [{ type: 'vmove.start', vehicle: 'v9' }, { type: 'move.step', to: 'zK6' }, { type: 'move.step', to: 'zK5' }]],
      ['APh', [{ type: 'advance', units: ['r1'], to: 'zK5' }]],
    ] as [string, Record<string, unknown>[]][]) {
      const all = beds(phase).map((b) => ({ ...b, s: b.state }));
      const [first, ...rest] = all;
      for (const p of script) {
        // The probe's refusal (or none) and the British legal list are the same in every twin before the step.
        const verdict = (x: typeof first) => (x!.engine.currentDecision(x!.s)?.owner === 'br' ? x!.engine.validate(x!.s, { ...p, side: 'br', decisionId: x!.engine.currentDecision(x!.s)!.id } as Action) : 'not his');
        for (const b of rest) {
          expect(verdict(b), `${b.name} ${phase} ${p.type}`).toBe(verdict(first));
          expect(legalOf(b.engine, b.s), `${b.name} ${phase} ${p.type}`).toBe(legalOf(first!.engine, first!.s));
        }
        if (verdict(first)) break;
        // The entry itself is the public moment (A12.15 Detection: a Dummy stack removed, a real one revealed or the
        // mover bounced; A12.41 for a vehicle): accepted alike, it shows what it shows.
        if (p['to'] === 'zK5') break;
        const steps = all.map((x) => {
          const t = x.engine.submit(x.s, { ...p, side: 'br', decisionId: x.engine.currentDecision(x.s)!.id } as Action);
          const out = { before: x.s, events: t.events as LoggedEvent[] };
          x.s = t.state;
          return out;
        });
        // Up to the first public event (an entry Detection, a PAATC, a "?" lost, a Dummy stack removed), the same British and spectator streams.
        const cut = (st: { before: GameState; events: LoggedEvent[] }, x: typeof first) =>
          ['br', null].map((v) => {
            const evs = JSON.parse(seatStream(x!.engine, st.before, st.events, v)) as { type: string }[];
            const k = evs.findIndex((e) => PUBLIC.has(e.type));
            return JSON.stringify(k < 0 ? evs : evs.slice(0, k));
          });
        const head = cut(steps[0]!, first);
        rest.forEach((b, i) => expect(cut(steps[i + 1]!, b), `${b.name} ${phase} ${p.type}`).toEqual(head));
        if (steps.some((st) => st.events.some((e) => PUBLIC.has(e.type)))) break;
      }
    }
  });

  it('a concealed AFV BU or CE, its turret one way or another, moving out of every Good Order LOS: the same British and spectator snapshots and streams', () => {
    // The British at zK8/zM8 are broken (no Good Order watcher): the AFV starts, turns its turret and drives off.
    const broken = (ps: PieceSpec[]) => ps.map((p) => (p.id === 'r1' || p.id === 'r2' || p.id === 'c9' ? { ...p, tags: { ...p.tags, broken: true } } : p));
    const tank = (tags: PieceSpec['tags']): PieceSpec[] => [q('qa'), { id: 'pz', def: 'ge.pzivf2', side: 'ge', hex: 'zK5', tags: { vca: 2, ca: 2, concealed: true, ...tags } }];
    const make = (tags: PieceSpec['tags']) => {
      const b = makeEngine({
        board: 'z',
        scenario: { firstSide: 'ge', date: '20 August 1942', month: 8, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'br', name: 'British', nationality: 'br', elr: 3 }] },
        modules: ASL,
        startPhase: 'MPh',
        counters: { [CZ_DEF_ID]: CZ_DEF, [CZ5_DEF_ID]: CZ5_DEF },
        terrain: { zK5: { terrain: 'brush' } },
        pieces: broken([...tank(tags), ...RUSSIANS]),
        seed: 'twins',
      });
      return b;
    };
    const A = make({});
    const B = make({ ce: true, ca: 4 });
    expect(view(A.engine, A.state)).toBe(view(B.engine, B.state));
    let sa = A.state;
    let sb = B.state;
    const turretA = { type: 'vmove.turret', tca: 3 };
    const turretB = { type: 'vmove.turret', tca: 5 };
    const script: [Record<string, unknown>, Record<string, unknown>][] = [[{ type: 'vmove.start', vehicle: 'pz' }, { type: 'vmove.start', vehicle: 'pz' }], [turretA, turretB]];
    for (const [pa, pb] of script) {
      const ta = A.engine.submit(sa, { ...pa, side: 'ge', decisionId: A.engine.currentDecision(sa)!.id } as Action);
      const tb = B.engine.submit(sb, { ...pb, side: 'ge', decisionId: B.engine.currentDecision(sb)!.id } as Action);
      expect(stream(A.engine, sa, ta.events as LoggedEvent[]), String(pa.type)).toBe(stream(B.engine, sb, tb.events as LoggedEvent[]));
      sa = ta.state;
      sb = tb.state;
      expect(view(A.engine, sa), String(pa.type)).toBe(view(B.engine, sb));
    }
    // Then the same step forward: still alike.
    const to = A.engine.legalActions(sa, 'ge').find((a) => a.type === 'move.step')!['to'];
    const ta = A.engine.submit(sa, { type: 'move.step', to, side: 'ge', decisionId: A.engine.currentDecision(sa)!.id } as Action);
    const tb = B.engine.submit(sb, { type: 'move.step', to, side: 'ge', decisionId: B.engine.currentDecision(sb)!.id } as Action);
    expect(stream(A.engine, sa, ta.events as LoggedEvent[])).toBe(stream(B.engine, sb, tb.events as LoggedEvent[]));
    expect(view(A.engine, ta.state)).toBe(view(B.engine, tb.state));
  });
});
