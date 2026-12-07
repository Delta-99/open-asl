/** Proportions of the counter face, shared by DOM portraits and the Pixi board. */
export function leaderNamePlacement(back: boolean) {
  // The broken face has its morale at bottom right and its illustration across the left.
  return { x: back ? 0.82 : 0.61, y: back ? 0.31 : 0.5, fontSize: 0.14 };
}
