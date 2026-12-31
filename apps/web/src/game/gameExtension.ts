import type { ReactNode, RefObject } from 'react';
import type { Action, Decision, HexId, LoggedEvent, Piece, PieceId, QueryEnv, SideId } from '@asl/engine';
import type { FireAttackCtx, ScenarioDef } from '@asl/rules';
import type { DeadlineClass } from '@asl/platform';
import type { FortHex } from '../board/BoardView';
import type { P } from '../fx/oba/obaGeom';

/*
 * What a module with rules of its own (a printed module's special rules, its Campaign Game) adds to the game screen. The
 * screens ask through these hooks and never name a module: a build without such a module gets the inert implementation,
 * which offers nothing, marks nothing and leaves every generic text as it is.
 */

type Act = Omit<Action, 'side' | 'decisionId'>;

/** A wheel entry a module adds: what it sends (none when greyed for information), why it is greyed, and the group it goes in. */
export interface ModuleEntry {
  key: string;
  label: string;
  hint: string;
  icon: string;
  disabled: string | null;
  action: Act | null;
  active?: boolean;
  /** The group it is listed under on the wheel. */
  group?: string;
}

/** What a module drafts during a setup and sends with it (opaque to the screen). */
export type ModuleSetupDraft = { readonly __moduleDraft: unique symbol };

/** A setup entry that changes the module's draft, kept on the screen until the setup is confirmed. */
export interface ModuleDraftEntry {
  key: string;
  label: string;
  hint: string;
  icon: string;
  disabled: string | null;
  active?: boolean;
  next: ModuleSetupDraft;
}

/** A counter a module gives the side to set up (a fortification of its order of battle), shown in the setup tray. */
export interface ModuleTrayCounter {
  key: string;
  /** Its marker art (`assets.json`). */
  marker: string;
  label: string;
  /** Its hex once drafted, null while in the tray. */
  at: HexId | null;
  /** Drafted to set up hidden. */
  hidden?: boolean;
}

/** Markers and text badges a module adds to counters the counter art does not print. */
export interface ModuleMarks {
  markers: Map<PieceId, string[]>;
  badges: Map<PieceId, string[]>;
}

/** The words of a charge made under the Banzai rules that a module names otherwise (its panel, wheel, calls and log). */
export type ChargeTextKey =
  | 'callTitle'
  | 'callOthers'
  | 'call'
  | 'charge'
  | 'chargeHint'
  | 'title'
  | 'count'
  | 'hint'
  | 'hintNoTarget'
  | 'declare'
  | 'impulse'
  | 'impulseHint'
  | 'impulseHintNext'
  | 'dff'
  | 'dffOthers'
  | 'declaredLog'
  | 'impulseOverLog'
  | 'impulseLog'
  | 'outLog'
  | 'endedLog'
  | 'status';

/** A road hex whose other terrain a module names (the road-or-other choice of a step into it). */
export interface ModuleRoadChoice {
  roadHint: string;
  otherLabel(mf: number): string;
  otherHint: string;
}

/** The game screen's module panels and marks (a module's own phases, purchases, choices made on the map). */
export interface ModuleUiArgs {
  env: QueryEnv;
  decision: Decision | undefined;
  /** The side this screen may act for now (undefined: none). */
  owner: SideId | undefined;
  /** Whose secrets the screen keeps (the seat's side; in a hotseat game, the side to act). */
  viewer: SideId | null;
  log: readonly LoggedEvent[];
  upTo: number;
  resolving: boolean;
  sideName(side: SideId): string;
  players?: Partial<Record<SideId, string>>;
  run(a: Act): string | null;
  check(a: Act): string | null;
  storeKey: string;
  paneRef: RefObject<HTMLDivElement | null>;
  toClient?: RefObject<((id: HexId) => P | null) | null>;
  /** An online match's clock chip, shown where the module's screens cover the match strip. */
  clock?: ReactNode;
}

export interface ModuleUi {
  on: boolean;
  /** The HUD's button that opens the module's own screen. */
  hud: { label: string; title: string; attention: boolean; onClick(): void } | null;
  /** Overlays over the whole screen. */
  overlay: ReactNode;
  /** The sheet and legend of a choice made on the map, inside the board's pane. */
  sheet: ReactNode;
  /** Marks over the map. */
  layer: ReactNode;
  /** Takes a click on the map when a choice is made there. */
  onHexClick(hex: HexId): boolean;
  /** Hexes the map brings into view as a choice on it opens. */
  focus: { key: string; hexes: HexId[] } | null;
  /** The side panel's words for a module's decision (its title and what to do). */
  panel: { title: string; text: string } | null;
}

export interface ModuleBoardLayerProps {
  env: QueryEnv;
  paneRef: RefObject<HTMLDivElement | null>;
  viewer: SideId | null;
  toClient: RefObject<((id: HexId) => P | null) | null>;
}

export interface GameExtension {
  /** Whether a module's own rules are in play in this game. */
  active(env: QueryEnv): boolean;
  /** Night under a module's own rules. */
  night(env: QueryEnv): boolean;
  /**
   * The Control markers to draw when a module decides which hexes' Control matters (a Campaign Game: its Strategic
   * Locations and the viewer's own secret Objective Hexes), or null for the scenario's own reading. `all`: every
   * Controlled hex.
   */
  controlChits(env: QueryEnv, viewer: SideId | null, all: Record<HexId, SideId>): Record<HexId, SideId> | null;

  // ------------------------------------------------------------------------------------------ setup
  /** The name of an entry edge a group was given. */
  edgeLabel(edge: string): string;
  /** Setup concealment without the OB's "?" limit, when a module grants it: its entry's words. */
  setupConcealment(env: QueryEnv): { label: string; hint: string; notTerrain: string } | null;
  /** An empty setup draft. */
  emptyDraft: ModuleSetupDraft;
  /** The setup wheel's draft entries for `hex` itself (counters placed on the map). */
  setupHexEntries(env: QueryEnv, side: SideId, hex: HexId, draft: ModuleSetupDraft): ModuleDraftEntry[];
  /** The setup wheel's draft entries for the units placed in a hex. */
  setupUnitEntries(env: QueryEnv, side: SideId, here: Piece[], draft: ModuleSetupDraft): ModuleDraftEntry[];
  /** The counters a module gives the side to set up, for the setup tray (null: none). */
  setupCounters(env: QueryEnv, side: SideId, draft: ModuleSetupDraft): { title: string; hint: string; counters: ModuleTrayCounter[] } | null;
  /** Where tray counter `key` may go now (itself left out of the draft): the hexes the map lights. */
  setupCounterHexes(env: QueryEnv, side: SideId, key: string, draft: ModuleSetupDraft): HexId[];
  /** The hexsides of `hex` tray counter `key` may point to; with none, `why` says why it may not go there. */
  setupCounterSides(env: QueryEnv, side: SideId, key: string, hex: HexId, draft: ModuleSetupDraft): { sides: number[]; why: string | null };
  /** The draft with tray counter `key` on `hex`, pointing to `hexside` (moved there when already drafted). */
  setupCounterPlace(env: QueryEnv, side: SideId, key: string, hex: HexId, hexside: number, draft: ModuleSetupDraft): ModuleSetupDraft;
  /** The draft with tray counter `key` back in the tray. */
  setupCounterTakeBack(key: string, draft: ModuleSetupDraft): ModuleSetupDraft;
  /** The engine actions sending the draft, sent one after the other before the setup itself. */
  draftActions(draft: ModuleSetupDraft): Act[];
  /** The fortification counters the board shows when a module draws its own (the draft's included), else null. */
  fortHexes(env: QueryEnv, viewer: SideId | null, draft: { side: SideId; draft: ModuleSetupDraft } | null): FortHex[] | null;

  // ------------------------------------------------------------------------------------------ the board
  /** Markers and badges a module adds to counters (null: none). */
  pieceMarks(env: QueryEnv, draft: ModuleSetupDraft | null): ModuleMarks | null;
  /** The text badges a module adds: their words and colour, by badge. */
  badges: Readonly<Record<string, { text(): string; color: number }>>;
  /** Stacks bound to charge this phase, with their targets (the map marks both). */
  charges(env: QueryEnv): { hex: HexId; target: HexId }[];
  /** The hover card's lines a module adds for a unit. */
  cardLines(env: QueryEnv, p: Piece): { label: string; marker?: string }[];
  /** A module's own counters and shading over the map. */
  BoardLayer(props: ModuleBoardLayerProps): ReactNode;

  // ------------------------------------------------------------------------------------------ play
  /** The "Your call" strip for something a module makes the side decide first this phase. */
  yourCall(env: QueryEnv, owner: SideId): { title: string; text: string } | null;
  /** Wheel entries on a hex during the side's own phase (fire support and the like). */
  phaseEntries(env: QueryEnv, owner: SideId, hex: HexId, check: (a: Act) => string | null): ModuleEntry[];
  /** Wheel entries on a hex at the start of the side's movement. */
  moveEntries(env: QueryEnv, owner: SideId, hex: HexId, check: (a: Act) => string | null): ModuleEntry[];
  /** Wheel entries on the CC Location at a CC declaration. */
  ccEntries(env: QueryEnv, decision: Decision | undefined, hex: HexId): ModuleEntry[];
  /** Units in `hex` a module forbids to move now (Move is shown greyed with the engine's reason). */
  heldUnits(env: QueryEnv, side: SideId, hex: HexId): PieceId[];
  /** A vehicle's note about a module's condition on its movement, or null. */
  vehicleNote(env: QueryEnv, v: Piece): string | null;
  /** A greyed entry for a vehicle a module keeps in its hex, or null. */
  vehicleStuck(env: QueryEnv, v: Piece): { label: string; hint: string } | null;
  /** A note for the fire preview, or null. */
  fireNote(env: QueryEnv, attack: FireAttackCtx): string | null;
  /** The road-or-other choice into a road hex whose other terrain a module names, or null. */
  roadChoice(env: QueryEnv, hex: HexId): ModuleRoadChoice | null;
  /** Whether a module names a charge under the Banzai rules by units of this nationality otherwise. */
  renamesCharge(env: QueryEnv, nationality: string | undefined): boolean;
  /** The module's words for such a charge. */
  chargeText(key: ChargeTextKey, params?: Record<string, string | number>): string;

  // ------------------------------------------------------------------------------------------ the log, HUD and match
  /** The log's lines (indented as the log is) for one of a module's events, or null for an event that is not its own. */
  logLines(env: QueryEnv, e: LoggedEvent, name: (id: string) => string, hex: (id: string) => string): { kind: 'fire' | 'move' | 'info' | 'cc' | 'phase'; text: string }[] | null;
  /** The HUD's name for a module's phase outside the Player Turn, or null. */
  phaseLabel(phase: string): string | null;
  /** The panels, overlays and map marks of a module's own decisions (a React hook: called on every render). */
  useModuleUi(args: ModuleUiArgs): ModuleUi;
  /** The match strip's clock chip for a module's game, or null. */
  clockChip(o: { cls: Exclude<DeadlineClass, 'window'>; mine: boolean; name: string; left: number; total: number; env: QueryEnv }): ReactNode;
  /** The match bar's words for a deadline class a module adds, or null. */
  deadlineText(cls: string, mine: boolean, name: string): string | null;
  /** The briefing's words for a module's own victory condition, or null. */
  victoryText(condition: { module?: string }, scenario: ScenarioDef): string | null;
}
