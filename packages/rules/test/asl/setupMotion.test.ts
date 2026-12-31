import { describe, expect, it } from 'vitest';
import type { RuleModule } from '@asl/engine';
import { aslCoreModules, piecesModule, turnModule, type ScenarioDef, type SetupAction } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { T3 } from '../../src/sk3/status';
import { act, makeEngine, playTo } from '../fixtures';

/* ASLRB D2.4: "A vehicle may not start a scenario set up onboard in Motion." */
const SK: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules];
const GE_FIRST: Partial<ScenarioDef> = { firstSide: 'ge', sides: [{ side: 'ge', name: 'German', nationality: 'ge', elr: 3 }, { side: 'ru', name: 'Russian', nationality: 'ru', elr: 3 }] };
const game = (modules: RuleModule[]) =>
  makeEngine({
    board: 'u',
    scenario: { ...GE_FIRST, forces: [{ id: 'ge', side: 'ge', units: [{ def: 'ge.pzivf2', count: 1 }], setup: { kind: 'area', description: 'test', hexes: ['uE4', 'uE5'] } }] } as never,
    modules,
    startPhase: 'setup',
    pieces: [{ id: 'r', def: 'ru.447', side: 'ru', hex: 'uI10' }],
  });
const place = (motion: boolean, id: string) => ({ type: 'setup.place', placements: { [id]: 'uE5' }, vehicles: { [id]: { vca: 0, ...(motion ? { motion: true } : {}) } } }) as unknown as SetupAction;

describe('ASLRB D2.4: no vehicle sets up onboard in Motion', () => {
  it('full ASL refuses a setup asking for Motion; the same setup stopped is accepted and the tank moves normally in its first MPh', () => {
    const { engine, state } = game([...SK, ...aslCoreModules]);
    const id = Object.values(state.pieces).find((p) => p.defId === 'ge.pzivf2')!.id;
    const d = engine.currentDecision(state)!;
    expect(engine.validate(state, { ...place(true, id), side: d.owner, decisionId: d.id } as never)).toMatch(/set up onboard in Motion \(ASLRB D2\.4\)/);
    let s = act(engine, state, place(false, id) as never).state;
    expect(s.pieces[id]!.tags[T3.motion]).toBeUndefined();
    s = playTo(engine, s, 'ge', 'MPh');
    expect(engine.legalActions(s, 'ge').some((a) => a.type === 'vmove.start' && a['vehicle'] === id)).toBe(true);
  });
  it('the Starter Kit keeps its own answer (it says nothing of it)', () => {
    const { engine, state } = game(SK);
    const id = Object.values(state.pieces).find((p) => p.defId === 'ge.pzivf2')!.id;
    const d = engine.currentDecision(state)!;
    expect(engine.validate(state, { ...place(true, id), side: d.owner, decisionId: d.id } as never)).toBeNull();
  });
});
