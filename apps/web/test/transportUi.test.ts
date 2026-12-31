import { describe, expect, it } from 'vitest';
import type { Piece } from '@asl/engine';
import { newGame, scenarioById } from '@asl/content';
import { transportEntries } from '../src/game/transportUi';

/*
 * The wheel entries for armored halftracks, Carriers, Removal and trailers (ASLRB D6.61, D6.631, D6.83, C10.4): what is
 * offered for a vehicle, greyed with the engine's reason when it refuses. On the towing test bed's SPW 251/1 (its AAMG
 * Removable as a LMG, Q&A to D6.631).
 */
function load() {
  const g = newGame(scenarioById('asl-testbed-towing')!, 'transport-view');
  const spw = Object.values(g.state.pieces).find((p) => p.defId === 'ge.spw2511')!;
  const env = g.engine.env(g.state);
  return { env, spw: { ...spw, loc: { kind: 'hex', hex: 'yM5' } } as Piece };
}

describe('transport wheel entries', () => {
  it('a stopped SPW offers "Abandon, taking AAMG → LMG"; with a refusal the entry is greyed with the reason', () => {
    const { env, spw } = load();
    const open = transportEntries(env, spw, () => null, false);
    const abandon = open.find((e) => /AAMG → LMG/.test(e.label))!;
    expect(abandon.disabled).toBeFalsy();
    expect(abandon.action).toEqual({ type: 'vehicle.abandon', vehicle: spw.id, remove: ['AAMG'] });
    expect(abandon.hint).toMatch(/D6\.631/);
    const greyed = transportEntries(env, spw, () => 'Only a crew of the halftrack\'s own nationality Removes its armament (ASLRB D6.631)', false).find((e) => /AAMG → LMG/.test(e.label))!;
    expect(greyed).toMatchObject({ disabled: true, hint: expect.stringMatching(/own nationality/) });
    expect(greyed.action).toBeUndefined();
  });

  it('while it moves there is no Abandon-with-Removal entry, and no trailer or quick dismount entry for a halftrack', () => {
    const { env, spw } = load();
    const moving = transportEntries(env, spw, () => null, true);
    expect(moving.some((e) => /AAMG → LMG/.test(e.label))).toBe(false);
    expect(moving.some((e) => e.action?.type === 'trailer.disconnect' || (e.action as { quick?: boolean } | undefined)?.quick)).toBe(false);
  });
});
