import { describe, expect, it } from 'vitest';
import type { Action, Engine, GameState, RuleModule } from '@asl/engine';
import { WRECK_CC_EXT, WRECK_CC_LAPSED_EVENT, WRECK_CC_PRE_EXT, aslCoreModules, ccHexes, piecesModule, turnModule, wreckCcCandidates } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { RU_VS_GE, act, makeEngine, playTo, type PieceSpec } from '../fixtures';

/*
 * Close Combat against a wreck (ASLRB D10.1): "A non-burning wreck may be attacked by either side, treating the wreck as if it
 * were still the original vehicle [EXC: for CC purposes it does not necessitate PAATC, cannot be Ambushed, and is considered CE
 * and Abandoned (and therefore Immobile and with no useable MG)]." Either side declares the attack ahead, at a phase decision
 * of its own in the Player Turn; it resolves as the CCPh ends, with no prompt: -1 CE, -1 Immobile, -1 no usable MG. A Final
 * DR below the CCV "eliminates" the wreck again, which does nothing unless it is at most half the CCV, when it burns
 * (A11.501). German Player Turn 1: a German 4-6-7 (CCV 5) in yM6 with a T-34 wreck; a Russian 4-4-7 (CCV 4) in yM8 with a
 * PzIVF2 wreck.
 */

const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
/** Sets a piece burning, as an attack that burned it would. */
const burner: RuleModule = {
  id: 'test.wreckCc.burn',
  install(r) {
    r.action<Action & { id: string }>({
      type: 'test.burn',
      decisionKinds: ['phase'],
      resolve(ctx, a) {
        ctx.emit('piece.tagged', { id: a.id, tags: { burning: true } });
      },
    });
  },
};
const ASL: RuleModule[] = [...SK, ...aslCoreModules, burner];
const ev = (r: { events: { type: string; payload: unknown }[] }, type: string) => r.events.filter((e) => e.type === type).map((e) => e.payload as Record<string, unknown>);
const PIECES: PieceSpec[] = [
  { id: 'w', def: 'ru.T34M43', side: 'ru', hex: 'yM6', tags: { vca: 0, ca: 0, wreck: true } },
  { id: 'sq', def: 'ge.467', side: 'ge', hex: 'yM6' },
  { id: 'w2', def: 'ge.pzivf2', side: 'ge', hex: 'yM8', tags: { vca: 0, ca: 0, wreck: true } },
  { id: 'r', def: 'ru.447', side: 'ru', hex: 'yM8' },
];
const game = (o: { dice?: number[]; modules?: RuleModule[]; phase?: string; extra?: PieceSpec[]; wreckSide?: string } = {}) =>
  makeEngine({
    pieces: [...PIECES.map((p) => (p.id === 'w' && o.wreckSide === 'ge' ? { ...p, def: 'ge.pzivf2', side: 'ge' } : p)), ...(o.extra ?? [])],
    scenario: { ...RU_VS_GE, firstSide: 'ge' },
    modules: o.modules ?? ASL,
    startPhase: o.phase ?? 'APh',
    dice: [...(o.dice ?? []), ...Array(200).fill(4)],
  });
const declare = (engine: Engine, s: GameState, attackers: string[], wreck: string) => act(engine, s, { type: 'cc.wreckPre', attackers, wreck } as never).state;
const pres = (engine: Engine, s: GameState, side: string) => engine.legalActions(s, side).filter((a) => a.type === 'cc.wreckPre');
/** On from the German APh through the CCPh, which asks nothing, into the Russian Player Turn. */
const throughCc = (engine: Engine, s: GameState) => {
  expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ge' });
  const r = act(engine, s, { type: 'endPhase' });
  expect(r.state.attacker).toBe('ru');
  return r;
};

describe('ASLRB D10.1: Close Combat against a wreck, declared ahead', () => {
  it('a wreck makes no CC Location: the CCPh with Infantry beside wrecks and no declaration passes with no stop', () => {
    const { engine, state } = game({ phase: 'CCPh' });
    expect(ccHexes(engine.env(state))).toEqual([]);
    const q = game();
    const r = throughCc(q.engine, q.state);
    expect(r.events.some((e) => e.type === 'turn.phaseStarted' && (e.payload as { phase: string }).phase === 'CCPh')).toBe(true);
    expect(ev(r, 'sk3.cc.vsVehicle')).toEqual([]);
    expect(r.state.ext[WRECK_CC_EXT]).toBeUndefined();
  });

  it('the phasing side declares in its APh; as the CCPh ends it resolves with no prompt: 3+3 -3 = 3 < CCV 5, no burn, no PAATC or Ambush; cleared, and the squad moves next turn', () => {
    const { engine, state } = game({ dice: [3, 3] });
    expect(pres(engine, state, 'ge')).toEqual([expect.objectContaining({ attackers: ['sq'], wreck: 'w' })]);
    const s = declare(engine, state, ['sq'], 'w');
    expect(s.ext[WRECK_CC_PRE_EXT]).toEqual({ decls: [{ side: 'ge', attackers: ['sq'], wreck: 'w' }] });
    expect(engine.currentDecision(s)).toMatchObject({ kind: 'phase', owner: 'ge' });
    const r = throughCc(engine, s);
    const [cc] = ev(r, 'sk3.cc.vsVehicle');
    expect(cc).toMatchObject({ side: 'ge', vehicle: 'w', ccv: 5, drm: -3, dr: [3, 3], result: 'eliminated', wreck: true });
    expect((cc!['drmExplain'] as { label: string }[]).map((x) => x.label)).toEqual([
      '-1 vs a wreck, considered CE (ASLRB D10.1)',
      '-1 vs a wreck, considered Abandoned and so Immobile (ASLRB D10.1)',
      '-1 vs a wreck, with no usable MG (ASLRB D10.1)',
    ]);
    expect(r.events.filter((e) => e.type === 'dice.rolled' && /PAATC|Ambush/.test(JSON.stringify(e.payload)))).toEqual([]);
    expect(r.state.pieces['w']!.tags['burning']).toBeUndefined();
    expect(r.state.hexMarkers['yM6']?.['melee']).toBeUndefined();
    expect(r.state.ext[WRECK_CC_PRE_EXT]).toBeUndefined();
    expect(r.state.ext[WRECK_CC_EXT]).toBeUndefined();
    const n = playTo(engine, r.state, 'ge', 'MPh');
    expect(n.turn).toBe(2);
    expect(engine.validate(n, { type: 'move.start', units: ['sq'], side: 'ge', decisionId: engine.currentDecision(n)!.id } as never)).toBeNull();
  });

  it('"either side": the other side declares in its DFPh (its own wreck too), resolved after the phasing side\'s: 2+1 -3 burns it', () => {
    const { engine, state } = game({ phase: 'DFPh', dice: [4, 4, 2, 1], wreckSide: 'ge' });
    expect(engine.currentDecision(state)).toMatchObject({ kind: 'phase', owner: 'ru' });
    let s = declare(engine, state, ['r'], 'w2');
    s = playTo(engine, s, 'ge', 'APh');
    // The German attacks its own side's wreck in yM6.
    s = declare(engine, s, ['sq'], 'w');
    const r = throughCc(engine, s);
    expect(ev(r, 'sk3.cc.vsVehicle').map((x) => [x['side'], x['vehicle'], x['dr']])).toEqual([['ge', 'w', [4, 4]], ['ru', 'w2', [2, 1]]]);
    expect(r.state.pieces['w2']!.tags['burning']).toBe(true);
    expect(r.state.pieces['w']!.tags['burning']).toBeUndefined();
  });

  it('naming it again cancels it: nothing resolves', () => {
    const { engine, state } = game();
    const s = declare(engine, declare(engine, state, ['sq'], 'w'), ['sq'], 'w');
    expect(s.ext[WRECK_CC_PRE_EXT]).toBeUndefined();
    const r = throughCc(engine, s);
    expect(ev(r, 'sk3.cc.vsVehicle')).toEqual([]);
    expect(ev(r, WRECK_CC_LAPSED_EVENT)).toEqual([]);
  });

  it('it lapses, logged, when the wreck has burned before the CCPh ends', () => {
    const { engine, state } = game({ phase: 'DFPh' });
    let s = declare(engine, state, ['r'], 'w2');
    s = playTo(engine, s, 'ge', 'APh');
    s = act(engine, s, { type: 'test.burn', id: 'w2' } as never).state;
    const r = throughCc(engine, s);
    expect(ev(r, WRECK_CC_LAPSED_EVENT)[0]).toMatchObject({ side: 'ru', attackers: ['r'], wreck: 'w2', reason: expect.stringMatching(/non-burning/) });
    expect(ev(r, 'sk3.cc.vsVehicle')).toEqual([]);
    expect(r.state.ext[WRECK_CC_PRE_EXT]).toBeUndefined();
  });

  it('refused with the reason: two MMC together, a second attack on one wreck, a Location with an enemy unit; in the CCPh none is offered', () => {
    const { engine, state } = game({ extra: [{ id: 'sq2', def: 'ge.467', side: 'ge', hex: 'yM6' }, { id: 'g3', def: 'ge.467', side: 'ge', hex: 'yM8' }] });
    const d = engine.currentDecision(state)!;
    const why = (s: GameState, attackers: string[], wreck: string) => engine.validate(s, { type: 'cc.wreckPre', attackers, wreck, side: 'ge', decisionId: engine.currentDecision(s)!.id } as never);
    expect(d.owner).toBe('ge');
    expect(why(state, ['sq', 'sq2'], 'w')).toMatch(/MMC with a SMC/);
    expect(why(state, ['g3'], 'w2')).toMatch(/enemy unit/);
    const s = declare(engine, state, ['sq'], 'w');
    expect(why(s, ['sq2'], 'w')).toMatch(/declared already/);
    const cc = game({ phase: 'CCPh' });
    expect(wreckCcCandidates(cc.engine.env(cc.state), 'ge')).toEqual([]);
  });

  it('a real CC Location elsewhere (yN9) is fought as before, then the declaration resolves', () => {
    const { engine, state } = game({ dice: [3, 3], extra: [{ id: 'g9', def: 'ge.467', side: 'ge', hex: 'yN9' }, { id: 'r9', def: 'ru.447', side: 'ru', hex: 'yN9' }] });
    const s = declare(engine, state, ['sq'], 'w');
    let x = act(engine, s, { type: 'endPhase' }).state;
    expect(x.phase).toBe('CCPh');
    expect(engine.currentDecision(x)?.kind).not.toBe('phase');
    const seen: string[] = [];
    const hit: string[] = [];
    const cc: string[] = [];
    for (let i = 0; i < 40 && x.phase === 'CCPh'; i++) {
      const d = engine.currentDecision(x)!;
      seen.push(d.kind);
      const l = engine.legalActions(x, d.owner);
      const pick = d.kind === 'ccDeclare' ? (l.find((a) => JSON.stringify(a['attacks']) !== '[]') ?? l[0]) : l[0];
      const t = engine.submit(x, { ...pick!, side: d.owner, decisionId: d.id } as Action);
      for (const e of t.events) {
        if (e.type === 'sk3.cc.vsVehicle') hit.push((e.payload as { vehicle: string }).vehicle);
        if (e.type === 'sk1.cc.attack') cc.push(e.type);
      }
      x = t.state;
    }
    expect(seen).toContain('ccDeclare');
    expect(cc.length).toBeGreaterThan(0);
    expect(hit).toEqual(['w']);
    expect(x.attacker).toBe('ru');
    expect(x.ext[WRECK_CC_PRE_EXT]).toBeUndefined();
  });

  it('the Starter Kit has no such declaration', () => {
    const { engine, state } = game({ modules: [...SK, burner] });
    expect(engine.legalActions(state, 'ge').some((a) => a.type === 'cc.wreckPre')).toBe(false);
  });
});
