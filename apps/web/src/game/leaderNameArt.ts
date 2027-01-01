/** Proportions of the counter face, shared by DOM portraits and the Pixi board. */
export function leaderNamePlacement(back: boolean, name: string) {
  // Keep the rotated name above the prone figure and morale box on the broken face.
  const room = back ? 0.46 : 0.88;
  const widthEm = name.length * 0.55; // Approximate average advance in bold Arial.
  const fontSize = Math.min(back ? 0.15 : 0.16, room / widthEm);
  return { x: back ? 0.86 : 0.61, y: back ? 0.26 : 0.48, fontSize };
}
