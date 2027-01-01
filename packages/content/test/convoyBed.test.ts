import { describe, expect, it } from 'vitest';
import { cubeDistance, type Action, type Engine, type GameState, type Piece } from '@asl/engine';
import { CONVOY_EXT, CONVOY_TAG, PLATOONS_EXT, PLATOON_MOVE_EXT, PLATOON_WAITING_EXT, redactState, convoyExitBest, convoyLeadOf, convoyLeaveReason, convoyOf, moveState, platoonMoveState, platoonsExt, playerTurnLeftovers } from '@asl/rules';
import { newGame, scenarioById, staticsFor } from '../src';
import { withoutSnipers } from './snipers';

/*
 * TB35, the Convoy test bed (ASLRB E11): five German trucks and halftracks entering in Convoy on/after Turn 1 by road hex
 * 4GG5, the Russians on the west half of board 4. Each test drives the Convoy by Impulses, lead vehicle first, every other
 * vehicle following into the hex the vehicle ahead held as the Impulse began.
 */

const SC = () => withoutSnipers(scenarioById('asl-testbed-convoy')!);
const map = () => staticsFor(SC()).map;
const submit = (engine: Engine, s: GameState, a: Record<string, unknown>) => {
  const d = engine.currentDecision(s)!;
  return engine.submit(s, { side: d.owner, decisionId: d.id, ...a } as Action).state;
};
const refusal = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id, ...a } as Action);
function setUp(engine: Engine, state: GameState): GameState {
  let s = state;
  for (let i = 0; i < 20; i++) {
    const d = engine.currentDecision(s);
    if (!d || (d.kind !== 'setup' && d.kind !== 'offboardSetup')) break;
    const legal = engine.legalActions(s, d.owner);
    s = submit(engine, s, legal.find((x) => x.type === 'setup.place' || x.type === 'setup.offboard') ?? legal[0]!);
  }
  return s;
}
/** Plays on, passing every chance and ending every phase, until `pred`. */
function until(engine: Engine, s0: GameState, pred: (s: GameState) => boolean): GameState {
  let s = s0;
  for (let i = 0; i < 600 && !pred(s) && !s.result; i++) {
    const d = engine.currentDecision(s);
    if (!d) break;
    const legal = engine.legalActions(s, d.owner);
    const pick = legal.find((a) => a.type === 'defPass') ?? legal.find((a) => a.type === 'platoon.end') ?? legal.find((a) => a.type === 'endPhase') ?? legal.find((a) => /pass|window/.test(a.type)) ?? legal[0];
    if (!pick) break;
    s = submit(engine, s, pick);
  }
  return s;
}
/** The Russian answers to every window the German moves open: no fire. */
function passRu(engine: Engine, s0: GameState): GameState {
  let s = s0;
  for (let i = 0; i < 40 && engine.currentDecision(s)?.owner === 'ru'; i++) {
    const L = engine.legalActions(s, 'ru');
    s = submit(engine, s, L.find((x) => x.type === 'defPass') ?? L.find((x) => /pass|window/.test(x.type)) ?? L[0]!);
  }
  return s;
}
const hexOf = (p: Piece | undefined): string => (p && (p.loc.kind === 'hex' || p.loc.kind === 'offboard') ? ((p.loc as { hex?: string }).hex ?? '') : '');
const distTo = (target: string) => (h: string) => {
  const m = map();
  const a = (m.hex(h) ?? m.offboardHex(h))?.cube;
  const b = (m.hex(target) ?? m.offboardHex(target))?.cube;
  return a && b ? cubeDistance(a, b) : 99;
};

/**
 * One Impulse of the moving Convoy: lead first, each vehicle to the hex the one ahead held as the Impulse began (the lead
 * toward `goal`, or off the map west when `exit`). `before(v)` runs before each vehicle's expenditure.
 */
function impulse(engine: Engine, s0: GameState, goal: string, opts: { exit?: boolean; before?: (s: GameState, v: string) => GameState } = {}): GameState {
  let s = s0;
  const st = platoonMoveState(engine.env(s))!;
  const rec = platoonsExt(engine.env(s)).list[st.platoon]!;
  const line = (rec.line ?? rec.members).filter((m) => st.units.includes(m));
  const at = Object.fromEntries(line.map((v) => [v, hexOf(s.pieces[v])]));
  const west = new Set(map().offboard('W').map((o) => o.id));
  for (const [i, v] of line.entries()) {
    if (opts.before) s = opts.before(s, v);
    if (!engine.legalActions(s, 'ge').some((a) => a.type === 'platoon.act' && a['vehicle'] === v)) continue;
    s = submit(engine, s, { type: 'platoon.act', vehicle: v });
    const L = engine.legalActions(s, 'ge');
    const steps = L.filter((a) => a.type === 'move.step').map((a) => String(a['to']));
    const ahead = i > 0 ? at[line[i - 1]!] : null;
    const lead = opts.exit && steps.some((h) => west.has(h)) ? steps.find((h) => west.has(h)) : steps.filter((h) => !h.includes('#')).sort((a, b) => distTo(goal)(a) - distTo(goal)(b))[0];
    const to = ahead && steps.includes(ahead) ? ahead : i === 0 ? lead : undefined;
    const pick = L.find((a) => a.type === 'vmove.start') ?? (to ? { type: 'move.step', to } : L.find((a) => a.type === 'vmove.delay'));
    if (pick) s = passRu(engine, submit(engine, s, pick));
    if (s.result) return s;
  }
  const end = engine.legalActions(s, 'ge').find((a) => a.type === 'platoon.impulseEnd');
  if (end) s = passRu(engine, submit(engine, s, end));
  return s;
}

/** The game at the German Turn 1 MPh, the Convoy offboard. */
function atMph(seed: string) {
  const g = newGame(SC(), seed);
  const s = until(g.engine, setUp(g.engine, g.state), (x) => x.phase === 'MPh' && x.attacker === 'ge');
  return { engine: g.engine, s };
}
const germans = (s: GameState) => Object.values(s.pieces).filter((p) => p.side === 'ge').map((p) => p.id).sort();

describe('TB35 Convoy test bed (E11)', () => {
  it('E11.1/E11.8: the entering vehicles form one Convoy offboard, a continuous line, each tagged with it; the lead is the first of its line', () => {
    const { engine, s } = atMph('tb35-form');
    const env = engine.env(s);
    const ids = germans(s);
    expect(ids).toHaveLength(5);
    const pl = convoyOf(env, ids[0]!)!;
    expect(pl.convoy).toBe(true);
    expect([...pl.members].sort()).toEqual(ids);
    expect(pl.line).toHaveLength(5);
    for (const id of ids) {
      expect(s.pieces[id]!.loc.kind).toBe('offboard');
      expect(s.pieces[id]!.tags[CONVOY_TAG]).toBe(pl.id);
      expect(convoyLeadOf(env, id)).toBe(pl.line![0]);
    }
    // E11.3: no Passengers.
    for (const id of ids) expect(env.query('vehicle.ppCapacity', { vehicle: id }, 3)).toBe(0);
    // E11.4: a Hindrance while moving.
    expect(env.query('vehicle.hindersMoving', { vehicle: ids[0]! }, false)).toBe(true);
  });

  it('E11.7 and the SSR: the whole Convoy, or its lead vehicles only, may enter (never one left offboard alone); a part not entered stays a Convoy with the same road hex', () => {
    const { engine, s: s0 } = atMph('tb35-partial');
    const pl = convoyOf(engine.env(s0), germans(s0)[0]!)!;
    const line = pl.line!;
    const offers = engine.legalActions(s0, 'ge').filter((a) => a.type === 'platoon.move').map((a) => (a['members'] as string[]).length);
    expect(offers.sort()).toEqual([2, 3, 5]);
    expect(refusal(engine, s0, { type: 'platoon.move', platoon: pl.id, members: line.slice(0, 4) })).toMatch(/left alone offboard/);
    expect(refusal(engine, s0, { type: 'platoon.move', platoon: pl.id, members: [line[0]!, line[2]!] })).toMatch(/one continuous part of its line/);
    let s = submit(engine, s0, { type: 'platoon.move', platoon: pl.id, members: [...line.slice(0, 2)].sort() });
    const env = engine.env(s);
    expect(convoyOf(env, line[0]!)!.id).toBe(pl.id);
    const rear = convoyOf(env, line[2]!)!;
    expect(rear.id).not.toBe(pl.id);
    expect(rear.line).toEqual(line.slice(2));
    for (let i = 0; i < 3 && platoonMoveState(engine.env(s)); i++) s = impulse(engine, s, '4A5');
    expect(convoyOf(engine.env(s), line[0]!)!.entryHex).toBe('4GG5');
    expect(s.pieces[line[0]!]!.loc.kind).toBe('hex');
    expect(s.pieces[line[2]!]!.loc.kind).toBe('offboard');
  });

  it('E11.2: one MP more per hex, at least one MP per road hex (two MP a road hex); E11.23: the D2.14 cost doubled, and doubled again for a Convoy vehicle in the hex', () => {
    const { engine, s: s0 } = atMph('tb35-cost');
    const pl = convoyOf(engine.env(s0), germans(s0)[0]!)!;
    let s = submit(engine, s0, { type: 'platoon.move', platoon: pl.id });
    const lead = pl.line![0]!;
    const spent: number[] = [];
    for (let i = 0; i < 4; i++) {
      s = impulse(engine, s, '4A5');
      spent.push(platoonMoveState(engine.env(s))!.spent[lead]!);
    }
    // Road hexes 4FF5 onward: two MP each.
    expect(spent[2]! - spent[1]!).toBe(2);
    expect(spent[3]! - spent[2]!).toBe(2);
    const env = engine.env(s);
    const other = pl.line![1]!;
    // E11.23 on a D2.14 cost of 1: x2 for the Convoy vehicle, x2 for the Convoy vehicle in the hex.
    expect(env.query('vehicle.crowdMp', { vehicle: lead, hex: '4FF5', others: [other] }, 1)).toBe(4);
    const ru = Object.values(s.pieces).find((p) => p.side === 'ru')!.id;
    expect(env.query('vehicle.crowdMp', { vehicle: ru, hex: '4FF5', others: [other] }, 1)).toBe(2);
    expect(env.query('vehicle.crowdMp', { vehicle: lead, hex: '4FF5', others: [ru] }, 1)).toBe(2);
  });

  it('E11.22/E11.24/E11.2: no Reverse, no re-entering the hex just left, no Overrun, no DEFENDER Motion attempt, no Start after a Stop', () => {
    const { engine, s: s0 } = atMph('tb35-refuse');
    const pl = convoyOf(engine.env(s0), germans(s0)[0]!)!;
    let s = submit(engine, s0, { type: 'platoon.move', platoon: pl.id });
    for (let i = 0; i < 3; i++) s = impulse(engine, s, '4A5');
    const lead = pl.line![0]!;
    const env = engine.env(s);
    expect(env.query('vehicle.cannotReverse', { vehicle: lead }, null)).toMatch(/E11\.22/);
    expect(env.query('vehicle.cannotAttemptMotion', { vehicle: lead }, null)).toMatch(/E11\.24/);
    s = submit(engine, s, { type: 'platoon.act', vehicle: lead });
    const back = moveState(engine.env(s))!.from!;
    expect(back).toBeTruthy();
    // Facing the hex it came from (its VCA turned toward it), it still may not go back into it.
    const ms0 = moveState(engine.env(s))!;
    const facing = [0, 1, 2, 3, 4, 5].find((vca) => {
      const t: GameState = { ...s, pieces: { ...s.pieces, [lead]: { ...s.pieces[lead]!, tags: { ...s.pieces[lead]!.tags, vca, ca: vca } } } };
      return engine.env(t).query('vehicle.stepIllegal', { ms: { ...ms0, vehicle: { ...ms0.vehicle!, vca } } as never, to: back }, null)?.includes('E11.22');
    });
    expect(facing).toBeDefined();
    const ms = moveState(engine.env(s))!;
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.step' && a['to'] === back)).toBe(false);
    void ms;
    // A Stop, then none Starts again this MPh.
    const stop = engine.legalActions(s, 'ge').find((a) => a.type === 'vmove.stop');
    expect(stop).toBeDefined();
    s = passRu(engine, submit(engine, s, stop!));
    expect(engine.env(s).query('vehicle.cannotStart', { vehicle: pl.line![1]! }, null)).toMatch(/Stop MP.*E11\.2/);
  });

  it('E11.251: a Convoy vehicle may not leave its Convoy with no Known enemy in its LOS; it may once one is, and moves on its own at once', () => {
    const { engine, s: s0 } = atMph('tb35-leave');
    const pl = convoyOf(engine.env(s0), germans(s0)[0]!)!;
    let s = submit(engine, s0, { type: 'platoon.move', platoon: pl.id });
    for (let i = 0; i < 3; i++) s = impulse(engine, s, '4A5');
    const lead = pl.line![0]!;
    expect(convoyLeaveReason(engine.env(s), lead)).toMatch(/E11\.251/);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'convoy.leave')).toBe(false);
    expect(refusal(engine, s, { type: 'convoy.leave', vehicle: lead })).toMatch(/E11\.251/);
    // Condition 1 also by a vehicle of its Convoy attacked at the end of the last Impulse, in its LOS.
    const attacked: GameState = { ...s, ext: { ...s.ext, [CONVOY_EXT]: { attacked: [pl.line![1]!] } } };
    expect(convoyLeaveReason(engine.env(attacked), lead)).toBeNull();
    // A Russian squad, Known, in the open beside the lead vehicle.
    const leadHex = hexOf(s.pieces[lead]);
    const near = map().neighbors(leadHex).find((h) => !Object.values(s.pieces).some((p) => hexOf(p) === h))!;
    const ru = Object.values(s.pieces).find((p) => p.side === 'ru' && p.defId === 'ru.447')!;
    const tags = { ...ru.tags };
    delete tags['concealed'];
    delete tags['hip'];
    s = { ...s, pieces: { ...s.pieces, [ru.id]: { ...ru, loc: { kind: 'hex', hex: near }, tags } } };
    expect(convoyLeaveReason(engine.env(s), lead)).toBeNull();
    // E11.2: no Overrun while in Convoy, even of a Known enemy in reach.
    const t = submit(engine, s, { type: 'platoon.act', vehicle: lead });
    expect(engine.env(t).query('move.vovrIllegal', { ms: moveState(engine.env(t))!, to: near, decl: {} as never }, null)).toMatch(/Overrun while part of a Convoy.*E11\.2/);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'convoy.leave' && a['vehicle'] === lead)).toBe(true);
    s = submit(engine, s, { type: 'convoy.leave', vehicle: lead });
    // It moves on its own at once; the rest is still the Convoy, waiting.
    expect(moveState(engine.env(s))?.units).toEqual([lead]);
    expect(convoyOf(engine.env(s), lead)).toBeNull();
    expect(convoyOf(engine.env(s), pl.line![1]!)!.members).toHaveLength(4);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'platoon.act')).toBe(false);
    // The Convoy's Impulses wait for it: the phase may not end meanwhile.
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'endPhase')).toBe(false);
    for (let i = 0; i < 30 && moveState(engine.env(s)); i++) {
      const L = engine.legalActions(s, 'ge');
      s = passRu(engine, submit(engine, s, (L.find((x) => x.type === 'vmove.end') ?? L.find((x) => x.type === 'vmove.stop'))!));
    }
    expect(moveState(engine.env(s))).toBeFalsy();
    expect(platoonMoveState(engine.env(s))!.units).toHaveLength(4);
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'platoon.act')).toBe(true);
    // E11.3: still no Passengers after leaving.
    expect(engine.env(s).query('vehicle.ppCapacity', { vehicle: lead }, 3)).toBe(0);
  });

  it('E11.254: a vehicle makes a Gap by its move only when E11.251 lets it leave; it then leads a new rear Convoy, which moves after the lead one', () => {
    const { engine, s: s0 } = atMph('tb35-newconvoy');
    const pl = convoyOf(engine.env(s0), germans(s0)[0]!)!;
    const line = pl.line!;
    let s = submit(engine, s0, { type: 'platoon.move', platoon: pl.id });
    for (let i = 0; i < 4; i++) s = impulse(engine, s, '4A5');
    expect(s.pieces[line[2]!]!.loc.kind).toBe('hex');
    // The next Impulse: the first two vehicles move on; the third looks for a step away from the line.
    const gapSteps = (x: GameState) => {
      const ahead = hexOf(x.pieces[line[1]!]);
      return engine
        .legalActions(x, 'ge')
        .filter((a) => a.type === 'move.step' && distTo(ahead)(String(a['to'])) > 1)
        .map((a) => String(a['to']));
    };
    let probe: string[] = [];
    let refused: (string | null)[] = [];
    let at = s;
    at = impulse(engine, at, '4A5', {
      before: (x, v) => {
        if (v !== line[2]) return x;
        const t = submit(engine, x, { type: 'platoon.act', vehicle: v });
        probe = map()
          .neighbors(hexOf(t.pieces[v]))
          .filter((h) => distTo(hexOf(t.pieces[line[1]!]))(h) > 1);
        refused = probe.map((h) => refusal(engine, t, { type: 'move.step', to: h }));
        expect(gapSteps(t)).toEqual([]);
        return x;
      },
    });
    void at;
    expect(probe.length).toBeGreaterThan(0);
    expect(refused.some((r) => /continuous line.*E11\.1/.test(r ?? '')), JSON.stringify(refused)).toBe(true);
    // A Known Russian squad beside the third vehicle: now it may leave (E11.251 condition 1), and its step away makes a Gap.
    const ru = Object.values(s.pieces).find((p) => p.side === 'ru' && p.defId === 'ru.447')!;
    const tags = { ...ru.tags };
    delete tags['concealed'];
    delete tags['hip'];
    const thirdAt = hexOf(s.pieces[line[2]!]);
    const spot = map().neighbors(thirdAt).find((h) => !Object.values(s.pieces).some((p) => hexOf(p) === h) && distTo(hexOf(s.pieces[line[1]!]))(h) > 1)!;
    s = { ...s, pieces: { ...s.pieces, [ru.id]: { ...ru, loc: { kind: 'hex', hex: spot }, tags } } };
    let went = '';
    s = impulse(engine, s, '4A5', {
      before: (x, v) => {
        if (v !== line[2]) return x;
        let t = submit(engine, x, { type: 'platoon.act', vehicle: v });
        const away = gapSteps(t).filter((h) => h !== spot && !h.includes('#'))[0] ?? gapSteps(t)[0];
        expect(away, JSON.stringify(engine.legalActions(t, 'ge').map((a) => a['to'] ?? a.type))).toBeTruthy();
        went = away!;
        t = passRu(engine, submit(engine, t, { type: 'move.step', to: away! }));
        return t;
      },
    });
    const env = engine.env(s);
    expect(hexOf(s.pieces[line[2]!]).split(':')[0]).toBe(went.split(':')[0]);
    // Two Convoys now: the lead one (first two vehicles) and a rear one led by the third vehicle.
    const front = convoyOf(env, line[0]!)!;
    expect(front.id).toBe(pl.id);
    expect([...front.members].sort()).toEqual([line[0]!, line[1]!].sort());
    const back = convoyOf(env, line[2]!)!;
    expect(back.id).not.toBe(pl.id);
    expect(back.line![0]).toBe(line[2]);
    expect(convoyLeadOf(env, line[3]!)).toBe(line[2]);
    // E11.21: the lead Convoy finishes its MPh first; the rear one waits.
    const st = platoonMoveState(env)!;
    expect(st.platoon).toBe(pl.id);
    expect(st.resume?.map((r) => r.platoon)).toEqual([back.id]);
    s = passRu(engine, submit(engine, s, { type: 'platoon.end' }));
    expect(platoonMoveState(engine.env(s))?.platoon).toBe(back.id);
    // Into the next Player Turn: both Convoys are whole and move again.
    s = until(engine, s, (x) => x.attacker === 'ge' && x.turn === 2 && x.phase === 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(engine.legalActions(s, 'ge').filter((a) => a.type === 'platoon.move').length).toBeGreaterThanOrEqual(2);
  });

  it('E11.251 condition 2: a radio AFV may leave when another non-Shocked/Stunned friendly radio AFV\'s crew sees a Known enemy; not a vehicle without a radio, not through a Stunned AFV', () => {
    const { engine, s: s0 } = atMph('tb35-radio');
    const pl = convoyOf(engine.env(s0), germans(s0)[0]!)!;
    let s = submit(engine, s0, { type: 'platoon.move', platoon: pl.id });
    for (let i = 0; i < 3; i++) s = impulse(engine, s, '4A5');
    const lead = pl.line![0]!;
    const leadHex = hexOf(s.pieces[lead]);
    // A Known Russian squad out of the lead vehicle's LOS, and a German PzKpfw IVH (radio) beside it, off the Convoy.
    const env0 = engine.env(s);
    const sees = (a: string, b: string) => env0.query('los.trace', { from: a, to: b }, { clear: true, hindrance: 0, parts: [] }).clear;
    const occupied = new Set(Object.values(s.pieces).map(hexOf));
    let ruHex = '';
    let afvHex = '';
    for (const h of [...map().hexes()].map((x) => x.id)) {
      if (occupied.has(h) || sees(leadHex, h)) continue;
      const n = map().neighbors(h).find((x) => !occupied.has(x) && !sees(leadHex, x) && sees(x, h));
      if (n) {
        ruHex = h;
        afvHex = n;
        break;
      }
    }
    expect(ruHex).not.toBe('');
    const ru = Object.values(s.pieces).find((p) => p.side === 'ru' && p.defId === 'ru.447')!;
    const tags = { ...ru.tags };
    delete tags['concealed'];
    delete tags['hip'];
    const tank: Piece = { id: 'ge.test.pzivh', defId: 'ge.pzivh', side: 'ge', loc: { kind: 'hex', hex: afvHex }, tags: { ca: 0, vca: 0 } } as Piece;
    const asAfv = (x: GameState): GameState => ({ ...x, pieces: { ...x.pieces, [lead]: { ...x.pieces[lead]!, defId: 'ge.pzivh' } } });
    s = { ...s, pieces: { ...s.pieces, [ru.id]: { ...ru, loc: { kind: 'hex', hex: ruHex }, tags }, [tank.id]: tank } };
    // The lead vehicle itself sees no Known enemy (condition 1 fails for it).
    expect(convoyLeaveReason(engine.env(s), lead)).toMatch(/E11\.251/);
    // As a radio AFV, the other radio AFV's crew sees one for it.
    expect(convoyLeaveReason(engine.env(asAfv(s)), lead)).toBeNull();
    // Not through a Stunned (or Shocked) AFV.
    const stunned = asAfv({ ...s, pieces: { ...s.pieces, [tank.id]: { ...tank, tags: { ...tank.tags, stun: 'fresh' } } } });
    expect(convoyLeaveReason(engine.env(stunned), lead)).toMatch(/E11\.251/);
  });

  it('E11.21: a vehicle lost mid-move is a Gap: the lead part finishes its MPh first, then the rear part goes on; next Player Turn clean', () => {
    const { engine, s: s0 } = atMph('tb35-gap');
    const pl = convoyOf(engine.env(s0), germans(s0)[0]!)!;
    const line = pl.line!;
    let s = submit(engine, s0, { type: 'platoon.move', platoon: pl.id });
    for (let i = 0; i < 3; i++) s = impulse(engine, s, '4A5');
    // The third vehicle (onboard by now) is eliminated as the next Impulse's last expenditure is made.
    const victim = line[2]!;
    expect(s.pieces[victim]!.loc.kind).toBe('hex');
    s = impulse(engine, s, '4A5', {
      before: (x, v) => (v === line[4] ? { ...x, pieces: { ...x.pieces, [victim]: { ...x.pieces[victim]!, loc: { kind: 'eliminated' } } } } : x),
    });
    let env = engine.env(s);
    const front = convoyOf(env, line[0]!)!;
    expect(front.id).toBe(pl.id);
    expect([...front.members].sort()).toEqual([line[0]!, line[1]!].sort());
    const back = convoyOf(env, line[3]!)!;
    expect(back.id).not.toBe(pl.id);
    expect(back.line).toEqual([line[3]!, line[4]!]);
    // The lead Convoy moves; the rear one waits.
    const st = platoonMoveState(env)!;
    expect(st.platoon).toBe(pl.id);
    expect([...st.units].sort()).toEqual([line[0]!, line[1]!].sort());
    expect(st.resume?.map((r) => r.platoon)).toEqual([back.id]);
    // E11.251 condition 1: a vehicle of the Convoy eliminated this MPh, in LOS, lets the others leave.
    expect(convoyLeaveReason(env, line[1]!)).toBeNull();
    expect(convoyLeaveReason(env, line[3]!)).toBeNull();
    const rearAt = hexOf(s.pieces[line[3]!]);
    s = passRu(engine, submit(engine, s, { type: 'platoon.end' }));
    env = engine.env(s);
    // E11.24: the lead Convoy ends its MPh in Motion as one unit.
    expect(s.pieces[line[0]!]!.tags['motion']).toBe(true);
    expect(s.pieces[line[1]!]!.tags['motion']).toBe(true);
    // The rear Convoy's MPh now.
    expect(platoonMoveState(env)?.platoon).toBe(back.id);
    expect(hexOf(s.pieces[line[3]!])).toBe(rearAt);
    s = impulse(engine, s, '4A5');
    expect(hexOf(s.pieces[line[3]!])).not.toBe(rearAt);
    s = until(engine, s, (x) => x.attacker === 'ge' && x.turn === 2 && x.phase === 'MPh');
    expect(s.turn).toBe(2);
    expect(playerTurnLeftovers(s)).toEqual([]);
    env = engine.env(s);
    const ext = (s.ext[CONVOY_EXT] ?? {}) as { stopped?: unknown; lost?: unknown };
    expect(ext.stopped).toBeUndefined();
    expect(ext.lost).toBeUndefined();
    // Both Convoys move again in the new MPh.
    expect(convoyOf(env, line[0]!)).toBeTruthy();
    expect(convoyOf(env, line[3]!)).toBeTruthy();
    expect(engine.legalActions(s, 'ge').filter((a) => a.type === 'platoon.move').length).toBeGreaterThanOrEqual(2);
    for (const v of [line[0]!, line[3]!]) expect(s.pieces[v]!.tags[CONVOY_TAG]).toBe(pl.id);
  });

  it('E11.8 and the VC: vehicles exited off the west edge as part of their Convoy count; four in one Convoy win at once', () => {
    const { engine, s: s0 } = atMph('tb35-exit');
    const pl = convoyOf(engine.env(s0), germans(s0)[0]!)!;
    const line = pl.line!;
    // The Convoy on the west road, lead at 4B5.
    const road = ['4B5', '4C5', '4D4', '4E4', '4F3'];
    const pieces = { ...s0.pieces };
    line.forEach((v, i) => (pieces[v] = { ...pieces[v]!, loc: { kind: 'hex', hex: road[i]! } }));
    let s: GameState = { ...s0, pieces };
    s = submit(engine, s, { type: 'platoon.move', platoon: pl.id });
    // A vehicle that has exited moves no more: it is never offered an expenditure again (E11.8), here or in later Impulses.
    let exitedSeen = 0;
    const noActForExited = (x: GameState) => {
      const gone = line.filter((v) => x.pieces[v]?.loc.kind === 'offboard' && (x.pieces[v]!.loc as { edge?: string }).edge === 'exited');
      exitedSeen = Math.max(exitedSeen, gone.length);
      const acts = engine.legalActions(x, 'ge').filter((a) => a.type === 'platoon.act').map((a) => String(a['vehicle']));
      expect(acts.filter((v) => gone.includes(v))).toEqual([]);
      return x;
    };
    for (let i = 0; i < 12 && !s.result && platoonMoveState(engine.env(s)); i++) s = impulse(engine, s, '4A5', { exit: true, before: noActForExited });
    expect(exitedSeen).toBeGreaterThanOrEqual(1);
    expect(convoyExitBest(engine.env(s), 2, 'W')).toBeGreaterThanOrEqual(4);
    expect(s.result?.winner).toBe('ge');
    // The tally is by Convoy: two Convoys' exits add up, a third's do not.
    const exits = { P1: [{ vehicle: 'a', edge: 'W' }, { vehicle: 'b', edge: 'W' }], P2: [{ vehicle: 'c', edge: 'W' }], P3: [{ vehicle: 'd', edge: 'W' }], P4: [{ vehicle: 'e', edge: 'E' }] };
    const t: GameState = { ...s0, ext: { ...s0.ext, [CONVOY_EXT]: { exits } } };
    expect(convoyExitBest(engine.env(t), 2, 'W')).toBe(3);
    expect(convoyExitBest(engine.env(t), 1, 'W')).toBe(2);
    expect(convoyExitBest(engine.env(t), 9)).toBe(5);
    const vc = { kind: 'custom', side: 'ge', module: 'convoy-exit', params: { count: 4, convoys: 2, edge: 'W' } };
    expect(engine.env(t).query('vc.achieved', { vc: vc as never }, null)).toBe(false);
    const u: GameState = { ...t, ext: { ...t.ext, [CONVOY_EXT]: { exits: { ...exits, P2: [...exits.P2, { vehicle: 'f', edge: 'W' }] } } } };
    expect(engine.env(u).query('vc.achieved', { vc: vc as never }, null)).toBe(true);
  });
});

describe('TB35 Convoy hidden information (A12.1, E11)', () => {
  const view = (engine: Engine, s: GameState) => JSON.stringify(redactState(engine, s, 'ru'));
  const slices = (engine: Engine, s: GameState) => {
    const ext = redactState(engine, s, 'ru').ext;
    return [PLATOONS_EXT, PLATOON_MOVE_EXT, PLATOON_WAITING_EXT, CONVOY_EXT].map((k) => ext[k]);
  };
  it('twin: a Convoy waiting offboard is no record in the other side\'s view', () => {
    const { engine, s } = atMph('tb35-twin1');
    const pl = convoyOf(engine.env(s), germans(s)[0]!)!;
    const none: GameState = { ...s, ext: { ...s.ext, [PLATOONS_EXT]: { ...platoonsExt(engine.env(s)), list: {} } } };
    expect(platoonsExt(engine.env(s)).list[pl.id]).toBeTruthy();
    expect(view(engine, s)).toBe(view(engine, none));
    // The owner's view keeps it.
    expect((redactState(engine, s, 'ge').ext[PLATOONS_EXT] as { list: Record<string, unknown> }).list[pl.id]).toBeTruthy();
  });
  it('twin: the rear part of a Convoy still offboard, and the move of members out of view, are not told', () => {
    const { engine, s: s0 } = atMph('tb35-twin2');
    const pl = convoyOf(engine.env(s0), germans(s0)[0]!)!;
    let s = submit(engine, s0, { type: 'platoon.move', platoon: pl.id, members: [...pl.line!.slice(0, 2)].sort() });
    for (let i = 0; i < 3; i++) s = impulse(engine, s, '4A5');
    const env = engine.env(s);
    const rear = Object.values(platoonsExt(env).list).find((r) => r.id !== pl.id)!;
    expect(rear.members.length).toBe(3);
    // One vehicle fewer waiting behind, and a different Impulse count of the members out of view.
    const gone = rear.line![2]!;
    const pieces = { ...s.pieces };
    delete pieces[gone];
    const st = platoonMoveState(env)!;
    const other: GameState = {
      ...s,
      pieces,
      ext: { ...s.ext, [PLATOONS_EXT]: { ...platoonsExt(env), list: { ...platoonsExt(env).list, [rear.id]: { ...rear, members: rear.members.filter((m) => m !== gone), line: rear.line!.filter((m) => m !== gone) } } }, [PLATOON_MOVE_EXT]: { ...st, impulse: st.impulse + 3 } },
    };
    const hidden = st.units.every((u) => !redactState(engine, s, 'ru').pieces[u]);
    expect(hidden).toBe(true);
    expect(slices(engine, s)).toEqual(slices(engine, other));
    expect(slices(engine, s)[1]).toBeUndefined();
  });
});
