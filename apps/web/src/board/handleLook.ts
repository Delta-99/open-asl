/**
 * A handle's opacities on the board. A greyed handle (its choice not open now: a window's time up, say) keeps the backing of
 * a live one, so it stands as clear of the counters beneath it as it did; only its glyph, label and line are dimmed.
 */
export function handleLook(disabled: boolean): { face: number; labelBg: number; ink: number; line: number } {
  return { face: 0.94, labelBg: 0.82, ink: disabled ? 0.45 : 1, line: disabled ? 0.45 : 1 };
}
