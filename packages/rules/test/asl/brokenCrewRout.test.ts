import { describe, expect, it } from 'vitest';
import type { Action, RuleModule } from '@asl/engine';
import type { CounterDef } from '../../src';
import { aslCoreModules, piecesModule, playerTurnLeftovers, turnModule } from '../../src';
import { sk1CoreModules } from '../../src/sk1';
import { sk2CoreModules } from '../../src/sk2';
import { sk3CoreModules } from '../../src/sk3';
import { act, makeEngine, playTo } from '../fixtures';

/*
 * ASLRB D5.311: an Inherent crew that breaks "must rout from the vehicle using normal Infantry rout procedures [EXC: it
 * expends all its initial-RtPh MF to be placed beneath the vehicle] ... If the crew routs ..., the vehicle is marked with an
 * Abandoned counter". A crew broken after its side's RtPh (a CCPh Sniper, A14.3) stays inside, rallies nowhere, and routs
 * out at the next RtPh. D6.1: the broken Passengers of the vehicle it Abandoned rout beneath it then too.
 */
const GE_CREW = { id: 'ge.128c', nationality: 'ge', kind: 'crew', quality: 'E', fp: 1, range: 2, morale: 8, brokenMorale: 8, selfRally: true, assaultFire: false, elrExempt: true } as CounterDef;
const tagger: RuleModule = {
  id: 'test.crewTag',
  install(r) {
    r.action<Action & { id: string; tags: Record<string, unknown> }>({ type: 'test.tag', decisionKinds: ['phase'], resolve: (ctx, a) => ctx.emit('piece.tagged', { id: a.id, tags: a.tags as Record<string, never> }) });
  },
};
const ASL: RuleModule[] = [piecesModule, turnModule, ...sk1CoreModules, ...sk2CoreModules, ...sk3CoreModules, ...aslCoreModules, tagger];
const SIDES = { firstSide: 'am', sides: [{ side: 'am', name: 'American', nationality: 'am', elr: 3 }, { side: 'ge', name: 'German', nationality: 'ge', elr: 3 }] };

describe('ASLRB D5.311, D6.1: a crew broken inside its truck after the RtPh', () => {
  it('in the next RPh it rallies nowhere; at the next RtPh it routs out beneath, broken under DM, the truck Abandoned, and its broken Passenger with it', () => {
    const { engine, state } = makeEngine({
      pieces: [
        { id: 'v', def: 'ge.opel', side: 'ge', hex: 'yM5', tags: { vca: 0 } },
        { id: 'p', def: 'ge.467', side: 'ge', aboard: 'v', tags: { broken: true } },
        { id: 's', def: 'am.666', side: 'am', hex: 'yA1' },
      ],
      scenario: SIDES as never,
      modules: ASL,
      counters: { 'ge.128c': GE_CREW },
      startPhase: 'CCPh',
      dice: Array(400).fill(4),
    });
    // The CCPh Sniper's dr 1 (A14.3): the crew breaks inside.
    let s = act(engine, state, { type: 'test.tag', id: 'v', tags: { crewBroken: true } } as never).state;
    s = playTo(engine, s, 'ge', 'RPh');
    expect(s.pieces['v']!.tags['crewBroken']).toBe(true);
    expect(Object.values(s.pieces).some((x) => x.defId === 'ge.128c')).toBe(false);
    expect(engine.legalActions(s, 'ge').some((a) => a.type.startsWith('rally') && JSON.stringify(a).includes('"v"'))).toBe(false);
    s = playTo(engine, s, 'ge', 'APh');
    const crew = Object.values(s.pieces).find((x) => x.defId === 'ge.128c')!;
    expect(crew.loc).toMatchObject({ kind: 'hex', hex: 'yM5' });
    expect(crew.tags['broken']).toBe(true);
    expect(crew.tags['dm']).toBe(true);
    expect(s.pieces['v']!.tags['abandoned']).toBe(true);
    expect(s.pieces['v']!.tags['crewBroken']).toBeUndefined();
    expect(s.pieces['p']!.loc).toMatchObject({ kind: 'hex', hex: 'yM5' });
    expect(s.pieces['p']!.tags['dm']).toBe(true);
    // Into the next Player Turn: nothing left over; the crew may try to rally in its RPh.
    s = playTo(engine, s, 'ge', 'RPh');
    expect(playerTurnLeftovers(s)).toEqual([]);
    expect(engine.legalActions(s, 'ge').some((a) => a.type.startsWith('rally') && JSON.stringify(a).includes(crew.id))).toBe(true);
  });
});
