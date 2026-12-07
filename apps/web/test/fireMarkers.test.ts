import { expect, it } from 'vitest';
import { act, makeEngine, RU_VS_GE } from '../../../packages/rules/test/fixtures';
import { unitMarkers } from '../src/board/BoardView';
import { declaredFireMarker } from '../src/game/fireMarkers';

it('keeps a ROF-retaining MMG unmarked when lining up another defensive shot (#348)', () => {
  const { engine, state } = makeEngine({
    board: 'z', scenario: RU_VS_GE, startPhase: 'MPh', dice: [5, 2, 5, 3],
    terrain: { zJ3: { terrain: 'building-stone' }, zK5: { terrain: 'building-stone' } },
    pieces: [
      { id: 'r', def: 'ru.447', side: 'ru', hex: 'zI4' },
      { id: 'g', def: 'ge.467', side: 'ge', hex: 'zK5' },
      { id: 'mg', def: 'ge.MMG', side: 'ge', heldBy: 'g' },
    ],
  });
  let s = act(engine, state, { type: 'move.start', units: ['r'] }).state;
  s = act(engine, s, { type: 'move.step', to: 'zJ3' }).state;
  s = act(engine, s, { type: 'defFire', decl: { units: [], sw: ['mg'], target: 'zJ3' } }).state;
  expect(s.pieces['mg']!.tags['rofFired']).toBe('first');
  expect(unitMarkers(s.pieces['mg']!)).not.toContain('First');
  expect(unitMarkers(s.pieces['g']!)).not.toContain('First');
  expect(declaredFireMarker(s.pieces['mg'], 'MPh', true)).toBeNull();
  expect(declaredFireMarker(s.pieces['mg'], 'DFPh', false)).toBeNull();
  // The squad still fires its own FP; its actual marker then appears without marking the MG.
  s = act(engine, s, { type: 'defPass' }).state;
  s = act(engine, s, { type: 'move.step', to: 'zK3' }).state;
  s = act(engine, s, { type: 'defFire', decl: { units: ['g'], sw: [], target: 'zK3' } }).state;
  expect(unitMarkers(s.pieces['g']!)).toContain('First');
  expect(unitMarkers(s.pieces['mg']!)).not.toContain('First');
});
it('retains normal declaration markers and leader direction of ROF', () => {
  const p = { tags: { fire: 'first' } } as Parameters<typeof declaredFireMarker>[0];
  expect(declaredFireMarker(p, 'MPh', true)).toBe('Final');
  expect(declaredFireMarker(p, 'MPh', true, true)).toBe('First');
  expect(declaredFireMarker(p, 'PFPh', false)).toBe('FirePrep');
});
