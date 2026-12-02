import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameEvent, GameState, RuleModule } from '@asl/engine';
import { aslCoreModules, ccAttackPreview, piecesModule, streetBuildings, turnModule, withdrawCandidates, type HexTerrainSpec, type ScenarioDef } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, type PieceSpec } from '../fixtures';

/*
 * Street Fighting (ASLRB A11.8, D7.211): a road running north-south through uO4-uO5-uO6, the stone buildings uN5 west and
 * uP5 east of uO5. The F4 and I5 Locations of the Comprehensive Example: the return, staying when pinned or on Wire.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const ASL: RuleModule[] = [...SK, ...aslCoreModules];
const road = (): HexTerrainSpec => ({ terrain: 'open', features: ['road:paved'] });
const TERRAIN: Record<string, HexTerrainSpec> = { uO4: road(), uO5: road(), uO6: road(), uN5: { terrain: 'building-stone' }, uP5: { terrain: 'building-stone' } };
const ROADS: [string, string][] = [['uO4', 'uO5'], ['uO5', 'uO6']];
const side = (first: 'ge' | 'ru'): Partial<ScenarioDef> => ({ firstSide: first, sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] });

const testModule: RuleModule = {
  id: 'test.street',
  install(r) {
    r.action<Action & { id: string; hex: string; wire?: boolean }>({
      type: 'test.teleport',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('piece.moved', { id: a.id, loc: { kind: 'hex', hex: a.hex, ...(a.wire ? { pos: { wire: 'on' } } : {}) } });
      },
    });
  },
};
function game(pieces: PieceSpec[], opts: { first?: 'ge' | 'ru'; dice?: number[]; startPhase?: string; terrain?: Record<string, HexTerrainSpec>; hexMarkers?: Record<string, Record<string, unknown>> } = {}) {
  return makeEngine({ board: 'u', scenario: side(opts.first ?? 'ge'), modules: ASL, extra: [testModule], terrain: { ...TERRAIN, ...opts.terrain }, roadHexsides: ROADS, startPhase: opts.startPhase ?? 'APh', pieces, ...(opts.dice ? { dice: opts.dice } : {}), ...(opts.hexMarkers ? { hexMarkers: opts.hexMarkers } : {}) });
}
const t34 = (hex = 'uO5', tags: PieceSpec['tags'] = {}): PieceSpec => ({ id: 't34', def: 'ru.T34M43', side: 'ru', hex, tags: { vca: 3, ca: 3, ...tags } });
const t34Mg: PieceSpec = { id: 't34c', def: 'ru.T34M43.cmg', side: 'ru', heldBy: 't34' };
const ev = <T,>(events: GameEvent[], type: string) => events.filter((e) => e.type === type).map((e) => e.payload as T);
const check = (engine: Engine, s: GameState, a: Record<string, unknown>) => engine.validate(s, { side: engine.currentDecision(s)!.owner, decisionId: engine.currentDecision(s)!.id, ...a } as never);
const passDff = (engine: Engine, s: GameState) => {
  while (engine.currentDecision(s)?.kind === 'firstFire') s = act(engine, s, { type: 'defPass' }).state;
  return s;
};

describe('A11.8: the Street Fighting hex', () => {
  it('a road hex with a building hex ADJACENT on both sides of its road; not with buildings on one side only', () => {
    const { engine, state } = game([]);
    expect(streetBuildings(engine.env(state), 'uO5')).toEqual(['uN5', 'uP5']);
    const one = game([], { terrain: { uP5: { terrain: 'open' } } });
    expect(streetBuildings(one.engine.env(one.state), 'uO5')).toEqual([]);
    // Not a road hex at all.
    expect(streetBuildings(engine.env(state), 'uN5')).toEqual([]);
  });
});

describe('A11.8: Street Fighting in the CCPh', () => {
  // The German 4-6-7 advances from the ground level of uN5 onto the T-34 in the road (PAATC 3+3), then CC.
  const fight = (dice: number[]) => {
    const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uN5' }, t34(), t34Mg], { dice });
    let s = act(engine, state, { type: 'advance', units: ['g'], to: 'uO5' }).state;
    expect(s.pieces['g']!.tags['streetFrom']).toBe('uN5');
    s = act(engine, s, { type: 'endPhase' }).state;
    return { engine, s };
  };
  it('-1 to the Street Fighter\'s CC vs the vehicle (cumulative with any Ambush), +1 to the vehicle\'s vs it; it returns after every attack', () => {
    const { engine, s: s0 } = fight([3, 3, 6, 5, 6, 5]);
    let s = s0;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccDeclare', owner: 'ge' });
    expect(ccAttackPreview(engine.env(s), 'uO5', 'ge', { attackers: ['g'], targets: ['t34'] }).drmNotes.map((n) => n.label)).toContain('-1 Street Fighting Ambush');
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['t34'] }] }).state;
    expect(ccAttackPreview(engine.env(s), 'uO5', 'ru', { attackers: ['t34'], targets: ['g'] }).drmNotes.map((n) => n.label)).toContain('+1 Street Fighting Ambush');
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['t34'], targets: ['g'] }] }).state;
    // Every attack made: it may go back to the Location it came from, only there, or stay.
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'ccWithdraw', owner: 'ge', data: { reason: 'end' } });
    expect(withdrawCandidates(engine.env(s), engine.currentDecision(s))).toEqual([expect.objectContaining({ unit: 'g', reason: 'street', only: 'uN5', must: false })]);
    expect(check(engine, s, { type: 'cc.withdraw', unit: 'g', to: 'uO4' })).toMatch(/returns only to/);
    const t = act(engine, s, { type: 'cc.withdraw', unit: 'g', to: 'uN5' });
    expect(t.state.pieces['g']!.loc).toEqual({ kind: 'hex', hex: 'uN5' });
    expect(t.state.pieces['g']!.tags['streetFrom']).toBeUndefined();
    expect(t.state.hexMarkers['uO5']?.['melee']).toBeUndefined();
  });

  it('the I5 example: pinned, it cannot return and is locked in Melee with the vehicle; on Wire it stays (F4)', () => {
    for (const how of ['pinned', 'wire'] as const) {
      const { engine, state } = game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uO5', tags: { advancedInto: 'uO5', streetFrom: 'uN5', ...(how === 'pinned' ? { pinned: true } : {}) } }, t34(), t34Mg], { dice: [6, 5, 6, 5], hexMarkers: { uO5: { cc: true } } });
      let s = how === 'wire' ? act(engine, state, { type: 'test.teleport', id: 'g', hex: 'uO5', wire: true }).state : state;
      s = act(engine, s, { type: 'endPhase' }).state;
      for (let i = 0; i < 6 && s.phase === 'CCPh'; i++) {
        const legal = engine.legalActions(s, engine.currentDecision(s)!.owner);
        expect(legal.some((a) => a.type === 'cc.withdraw')).toBe(false);
        s = act(engine, s, legal.find((a) => a.type === 'cc.declare' && (a['attacks'] as unknown[]).length > 0) ?? legal.find((a) => a.type === 'cc.declare' || a.type === 'cc.stay')!).state;
      }
      expect(s.pieces['g']!.loc).toMatchObject({ hex: 'uO5' });
      expect(s.hexMarkers['uO5']?.['melee']).toBe(true);
      expect(s.pieces['g']!.tags['streetFrom']).toBeUndefined();
    }
  });

  it('across turns: back in its building, the squad moves in its next MPh; no Street Fighting tag is left', () => {
    const { engine, s: s0 } = fight([3, 3, 6, 5, 6, 5]);
    let s = act(engine, s0, { type: 'cc.declare', attacks: [{ attackers: ['g'], targets: ['t34'] }] }).state;
    s = act(engine, s, { type: 'cc.declare', attacks: [{ attackers: ['t34'], targets: ['g'] }] }).state;
    s = act(engine, s, { type: 'cc.withdraw', unit: 'g', to: 'uN5' }).state;
    for (let i = 0; i < 300 && !(s.attacker === 'ge' && s.phase === 'MPh'); i++) {
      const legal = engine.legalActions(s, engine.currentDecision(s)!.owner);
      s = act(engine, s, legal.find((a) => ['defPass', 'move.end', 'endPhase', 'cc.announced', 'cc.stay', 'cc.arranged'].includes(a.type)) ?? legal.find((a) => a.type === 'cc.declare' && (a['attacks'] as unknown[]).length === 0) ?? legal[0]!).state;
    }
    expect(s.phase).toBe('MPh');
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'move.start' && (a['units'] as string[]).includes('g'))).toBe(true);
    for (const p of Object.values(s.pieces)) expect(p.tags['streetFrom']).toBeUndefined();
  });
});

describe('D7.211: Street Fighting CC Reaction Fire', () => {
  // The T-34 starts in uO4 (Start MP) and drives into uO5; the German 4-6-7 on the ground level of uN5 reacts.
  const setup = (dice: number[], tags: PieceSpec['tags'] = {}) => game([{ id: 'g', def: 'ge.467', side: 'ge', hex: 'uN5', tags }, t34('uO4'), t34Mg], { first: 'ru', startPhase: 'MPh', dice });
  it('offered from the building beside the road: PAATC, then CC at -1 Street Fighting, +2 Non-Stopped; the squad stays in its building', () => {
    // PAATC 3+3 passes; CC 2+1 = 3, +2 -1 = 4 < CCV 5: the T-34 is eliminated.
    const { engine, state } = setup([3, 3, 2, 1]);
    let s = passDff(engine, act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state);
    s = act(engine, s, { type: 'move.step', to: 'uO5' }).state;
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'firstFire', owner: 'ge' });
    expect(engine.legalActions(s, 'ge')).toContainEqual(expect.objectContaining({ type: 'reactionFire.street', unit: 'g' }));
    const r = act(engine, s, { type: 'reactionFire.street', unit: 'g' });
    const cc = ev<{ drmExplain: { label: string }[]; result: string; reaction: boolean }>(r.events, 'sk3.cc.vsVehicle')[0]!;
    expect(cc.drmExplain.map((d) => d.label)).toEqual(expect.arrayContaining(['+2 vs Motion/Non-Stopped vehicle', '-1 Street Fighting Ambush (ASLRB A11.8)']));
    expect(cc).toMatchObject({ result: 'eliminated', reaction: true });
    expect(r.state.pieces['g']!.loc).toEqual({ kind: 'hex', hex: 'uN5' });
    expect(r.state.pieces['g']!.tags['fire']).toBe('first');
  });
  it('not by a unit already marked as having fired (D7.211)', () => {
    const { engine, state } = setup([], { fire: 'first' });
    let s = passDff(engine, act(engine, state, { type: 'vmove.start', vehicle: 't34' }).state);
    s = act(engine, s, { type: 'move.step', to: 'uO5' }).state;
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'reactionFire.street')).toBe(false);
  });
});
