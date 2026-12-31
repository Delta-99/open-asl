import { describe, expect, it } from 'vitest';
import type { LoggedEvent, Piece } from '@asl/engine';
import { fixtureActions, newGame, scenarioById } from '@asl/content';
import { describeEvents } from '../src/game/describe';
import { statusOf } from '../src/board/StackPeek';
import { scroungeEntries, scroungeWeaponsText } from '../src/game/crewUi';

/*
 * Crews out of their vehicles as the app shows them (ASLRB D5.311, D5.34, D5.341): the log lines of an unprotected crew's
 * break, pin, elimination and rout out, a Recalled AFV's forced Abandonment, and the stack card's lines. On the towing test
 * bed's two-crews fixture (an Abandoned SPW 251/1 and its crew beneath it).
 */
function load() {
  const g = newGame(scenarioById('asl-testbed-towing')!, 'crew-view');
  let state = g.state;
  for (const a of fixtureActions(g.engine, state, 'tow-two-crews')) state = g.engine.submit(state, a).state;
  const spw = Object.values(state.pieces).find((p) => p.defId === 'ge.spw2511')!;
  const crew = Object.values(state.pieces).find((p) => p.side === 'ge' && p.loc.kind === 'hex' && (p.loc as { hex: string }).hex === (spw.loc as { hex: string }).hex && p.id !== spw.id && p.defId.endsWith('c'))!;
  return { g, state, spw, crew };
}
const ev = (seq: number, type: string, payload: Record<string, unknown>) => ({ seq, type, payload }) as unknown as LoggedEvent;

describe('Unprotected crews and forced Abandonment in the log and on the stack card', () => {
  it('the log tells a crew broken, pinned, eliminated, routed out, and a Recalled AFV abandoned, each with its rule', () => {
    const { g, state, spw, crew } = load();
    const events = [
      ev(1, 'asl.crew.broken', { vehicle: spw.id, by: 'General Collateral Attack: the crew failed its MC' }),
      ev(2, 'asl.crew.pinned', { vehicle: spw.id, by: 'Sniper' }),
      ev(3, 'asl.crew.eliminated', { vehicle: spw.id, by: 'General Collateral Attack: K on the unprotected crew' }),
      ev(4, 'asl.vehicle.abandon', { vehicle: spw.id, crew: crew.id, forced: 'rout' }),
      ev(5, 'asl.crew.routedOut', { vehicle: spw.id, crew: crew.id }),
      ev(6, 'asl.vehicle.abandon', { vehicle: spw.id, crew: crew.id, forced: 'recall' }),
    ];
    const text = describeEvents(g.engine.env(state), events, 'ge').map((l) => l.text);
    expect(text).toHaveLength(5);
    expect(text[0]).toMatch(/breaks inside it, and it Stops .*D5\.311/);
    expect(text[1]).toMatch(/pinned .*A7\.82/);
    expect(text[2]).toMatch(/eliminated, and it is Abandoned .*D5\.311/);
    expect(text[3]).toMatch(/routs out beneath it.*D5\.311/);
    expect(text[4]).toMatch(/may not re-crew it \(D5\.341\)/);
  });

  it('the stack card names a broken crew inside, and a crew counter\'s Stun +1 and the vehicle it may not re-crew', () => {
    const { g, state, spw, crew } = load();
    const env = g.engine.env(state);
    const labels = (p: Piece) => statusOf(env, p).map((x) => x.label).join(' | ');
    expect(labels({ ...spw, tags: { ...spw.tags, crewBroken: true } })).toMatch(/Crew broken inside.*D5\.311/);
    expect(labels({ ...crew, tags: { ...crew.tags, stunPlus1: true, noRecrew: spw.id } })).toMatch(/Stun \+1.*D5\.34.*D5\.341/);
    expect(labels(crew)).not.toMatch(/Stun \+1/);
  });

  it('the wheel offers the crew to scrounge its Abandoned SPW, greyed outside the RPh; the log and stack card tell it Scrounged (D10.5)', () => {
    const { g, state, spw, crew } = load();
    const env = g.engine.env(state);
    const check = (a: object) => g.engine.validate(state, { ...a, side: 'ge', decisionId: g.engine.currentDecision(state)!.id } as never);
    const [e] = scroungeEntries(env, [crew], [spw], check);
    expect(e!.disabled).toBe(true);
    expect(e!.hint).toMatch(/Rally Phase.*D10\.5/);
    // Each weapon taken is named by its counter: an ATR (British Vehicle Note Q) is not counted as a MG.
    const held = (id: string, defId: string) => ({ id, defId, side: 'ge', loc: { kind: 'held' as const, by: crew.id }, tags: {} });
    const after = g.engine.env({ ...state, pieces: { ...state.pieces, x: held('x', 'ge.LMG'), y: held('y', 'ge.ATR') } });
    const lines = describeEvents(after, [ev(1, 'asl.scrounge.vehicle', { unit: crew.id, vehicle: spw.id, dr: 2, taken: ['x', 'y'] }), ev(2, 'asl.vehicle.selfDestruct', { vehicle: spw.id, crew: crew.id, destroy: 'wreck' })], 'ge').map((l) => l.text);
    expect(lines[0]).toMatch(/scrounges .*dr 2, German LMG and German ATR taken; .*D10\.5/);
    expect(lines[0]).not.toMatch(/MG taken as LMG/);
    expect(lines[1]).toMatch(/a wreck \(D5\.411\)/);
    const labels = statusOf(env, { ...spw, tags: { ...spw.tags, scrounged: true, wpnDisabled: 'AAMG,BMG' } }).map((x) => x.label).join(' | ');
    expect(labels).toMatch(/Scrounged.*Disabled: AAMG, BMG/);
    // A scrounged wreck's card says so too (it may not be scrounged again).
    expect(statusOf(env, { ...spw, tags: { ...spw.tags, wreck: true, scrounged: true } }).map((x) => x.label)).toEqual(['wreck', 'Scrounged: may not be scrounged again (D10.5)']);
    expect(scroungeEntries(env, [crew], [{ ...spw, tags: { ...spw.tags, scrounged: true } }], check)[0]!.hint).toMatch(/Already Scrounged/);
  });
});

describe('Scrounge entries name what the vehicle has (D10.5, D10.51; British Vehicle Note Q)', () => {
  it('the Carrier B offers its AAMG and its ATR Main Armament, the ATR named as itself', () => {
    const g = newGame(scenarioById('asl-testbed-transports')!, 'carrb-scrounge');
    const carrb = Object.values(g.state.pieces).find((p) => p.defId === 'br.carrb')!;
    expect(scroungeWeaponsText(g.engine.env(g.state), carrb)).toBe('AAMG and ATR');
  });
});
