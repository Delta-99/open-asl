import { expect, it } from 'vitest';
import { newGame, SK_S7, SK_S30 } from '@asl/content';
import { gun, mmc, piecesToPlace, swHeldBy } from '@asl/rules';
import { previewTheirWeapons, privateGunCounters, visibleSetupPlacements } from '../src/game/setupPreview';

it('S7 opponent sees only the LMGs actually placed, even when moved off their original squads', () => {
  const { engine, state } = newGame(SK_S7, 'preview');
  const units = piecesToPlace(engine.env(state), engine.currentDecision(state)!);
  const weapons = units.flatMap((p) => swHeldBy(state, p.id));
  expect(weapons.map((w) => w.defId)).toEqual(['ge.LMG', 'ge.LMG']);
  const [a, b] = weapons.map((w) => w.id);
  const original = units.filter((p) => swHeldBy(state, p.id).length);
  const others = units.filter((p) => p.defId === 'ge.468');
  const placed = { [original[0]!.id]: 'zM7', [original[1]!.id]: 'zN7', [others[0]!.id]: 'zM6', [others[1]!.id]: 'zN6' };
  function view(draft: Record<string, string>) {
    const pieces = { ...state.pieces };
    previewTheirWeapons(pieces, weapons, placed, draft);
    return weapons.map((w) => pieces[w.id]!.loc);
  }
  const tray = { kind: 'offboard', edge: 'setup' };
  expect(view({})).toEqual([tray, tray]);
  expect(view({ [a!]: 'zM6', [b!]: 'zN6' })).toEqual(others.slice(0, 2).map((p) => ({ kind: 'held', by: p.id })));
  expect(view({ [b!]: 'zN6' })).toEqual([tray, { kind: 'held', by: others[1]!.id }]);
  expect(swHeldBy(state, original[0]!.id)).toHaveLength(1);
});

it('shows a weapon in a shared hex without assigning a guessed carrier or restoring a redacted weapon', () => {
  const { engine, state } = newGame(SK_S7, 'stack');
  const units = piecesToPlace(engine.env(state), engine.currentDecision(state)!);
  const weapons = units.flatMap((p) => swHeldBy(state, p.id));
  const pieces = { ...state.pieces };
  const loc = { kind: 'hex', hex: 'zM7' } as const;
  const stack = units.slice(0, 2);
  for (const unit of stack) pieces[unit.id] = { ...unit, loc };
  const placed = Object.fromEntries(stack.map((unit) => [unit.id, loc.hex]));
  const visible = weapons[0]!.id;
  const hidden = weapons[1]!.id;
  delete pieces[hidden];
  previewTheirWeapons(pieces, weapons, placed, { [visible]: loc.hex, [hidden]: loc.hex });
  // Setup drafts currently share weapon locations but not carrier IDs.
  // With multiple units in the hex, the preview cannot determine possession.
  expect(pieces[visible]!.loc).toEqual(loc);
  expect(pieces[hidden]).toBeUndefined();
});

it('S30 hides Gun and crew locations from the American draft throughout reassignment (SK4 6.3–6.4)', () => {
  const { engine, state } = newGame(SK_S30, 'draft', { los: 'grid' });
  const env = engine.env(state);
  const units = piecesToPlace(env, engine.currentDecision(state)!);
  const weapons = units.flatMap((p) => swHeldBy(state, p.id));
  const guns = weapons.filter((w) => gun(env, w));
  const crews = units.filter((u) => mmc(env, u)?.kind === 'crew');
  const hidden = privateGunCounters(env, units, guns);
  expect(hidden).toEqual(new Set([...guns, ...crews].map((p) => p.id)));

  const at = guns[0]!.id;
  const crew = crews[0]!.id;
  const other = crews[1]!.id;
  const squad = units.find((p) => p.defId === 'ge.447')!.id;
  const lmg = weapons.find((p) => p.defId === 'ge.LMG')!.id;
  const positions = { [squad]: 'uQ7', [crew]: 'uQ5', [other]: 'uQ9' };
  const visible = { [squad]: 'uQ7' };
  // A crew may be placed before the Gun. Even an ordinary SW can't disclose its position.
  expect(visibleSetupPlacements({ ...positions, [lmg]: 'uQ5' }, { [lmg]: crew }, hidden)).toEqual(visible);
  for (const holder of [crew, squad, other]) {
    const draft = visibleSetupPlacements({ ...positions, [at]: positions[holder]! }, { [at]: holder }, hidden);
    expect(draft).toEqual(visible);
    const pieces = { ...state.pieces };
    previewTheirWeapons(pieces, weapons, draft, draft);
    expect(pieces[at]!.loc).toEqual({ kind: 'offboard', edge: 'setup' });
  }
  expect(visibleSetupPlacements({ ...positions, [lmg]: 'uQ7' }, { [lmg]: squad }, hidden)).toEqual({ ...visible, [lmg]: 'uQ7' });
});

it('keeps placements public when the scenario rules out Gun HIP', () => {
  const scenario = { ...SK_S30, ssr: [...SK_S30.ssr, { module: 'no-hip', text: 'No Gun HIP' }] };
  const { engine, state } = newGame(scenario, 'no-hip', { los: 'grid' });
  const env = engine.env(state);
  const units = piecesToPlace(env, engine.currentDecision(state)!);
  const guns = units.flatMap((p) => swHeldBy(state, p.id)).filter((w) => gun(env, w));
  expect(guns).toHaveLength(2);
  expect(privateGunCounters(env, units, guns).size).toBe(0);
});
