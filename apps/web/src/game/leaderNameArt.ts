/** Proportions of the counter face, shared by DOM portraits and the Pixi board. */
export function leaderNamePlacement(back: boolean) {
  // Leave the broken face's bottom-right morale box clear; its name has less vertical room.
  return { x: back ? 0.82 : 0.61, y: back ? 0.32 : 0.48, fontSize: back ? 0.15 : 0.16 };
}
