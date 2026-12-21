import { expect, it } from 'vitest';
import { defaultSwAssignment, isEmplaced, isHidden, piecesToPlace, redactState, type SetupAction } from '@asl/rules';
import { newGame, SK_S30 } from '../src';

// SK4 6.3–6.4, Emplacement and Manhandling example, p. 22. A non-crew may possess the Gun
// but cannot get HIP or Emplacement from it, even where the original crew could have hidden.
it.each(['ge.447', 'ge.238h'])('S30: a German %s taking over a Gun sets up in the open', (def) => {
  const { engine, state } = newGame(SK_S30, 's30', { los: 'grid' });
  const env = engine.env(state);
  const units = piecesToPlace(env, engine.currentDecision(state)!);
  const base = engine.legalActions(state, 'ge').find((a) => a.type === 'setup.place') as SetupAction;
  const gun = Object.keys(base.guns!).find((id) => base.guns![id]!.hip)!;
  const assigned = defaultSwAssignment(env, units, {});
  const crew = assigned[gun]!;
  const unit = units.find((p) => p.defId === def && !Object.values(assigned).includes(p.id))!.id;
  const placements = { ...base.placements, [unit]: base.placements[crew]!, [crew]: base.placements[unit]! };
  const draft = { ...base, placements, sw: { ...assigned, [gun]: unit } };
  expect(engine.validate(state, draft)).toMatch(/crew/i);
  const open = { ...draft, guns: { ...base.guns, [gun]: { ca: base.guns![gun]!.ca } } };
  expect(engine.validate(state, open)).toBeNull();
  const after = engine.submit(state, open).state;
  expect(after.pieces[gun]!.loc).toEqual({ kind: 'held', by: unit });
  expect(isEmplaced(after.pieces[gun]!)).toBe(false);
  expect(isHidden(after.pieces[gun]!)).toBe(false);
  expect(isHidden(after.pieces[unit]!)).toBe(false);
  for (const side of ['am', 'ge']) {
    const view = redactState(engine, after, side);
    expect(view.pieces[gun]?.loc).toEqual({ kind: 'held', by: unit });
    expect(view.pieces[unit]?.loc).toMatchObject({ hex: placements[unit] });
  }
  let play = after;
  for (let i = 0; i < 50 && play.phase !== 'MPh'; i++) {
    const actions = engine.legalActions(play, engine.currentDecision(play)!.owner);
    play = engine.submit(play, actions.find((a) => a.type === 'endPhase') ?? actions[0]!).state;
  }
  expect(play.phase).toBe('MPh');
  expect(play.pieces[gun]!.loc).toEqual({ kind: 'held', by: unit });
  expect(isEmplaced(play.pieces[gun]!)).toBe(false);
  expect(isHidden(play.pieces[unit]!)).toBe(false);

  const original = engine.submit(state, base).state;
  expect(isEmplaced(original.pieces[gun]!)).toBe(true);
  expect(isHidden(original.pieces[gun]!)).toBe(true);
  expect(isHidden(original.pieces[crew]!)).toBe(true);
});
