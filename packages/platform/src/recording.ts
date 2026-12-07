/** Seed remains in private/game for live online matches; this header contains no hidden game state. */
export interface MatchRecordingHeader {
  format: 1;
  initialRuntimeId: string;
  /** Resolved scenario, including balance and campaign refit, serialized to avoid Firestore nesting limits. */
  scenarioJson: string;
}
