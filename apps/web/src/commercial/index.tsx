import type { GameExtension, ModuleSetupDraft } from '../game/gameExtension';

/* The game screen's module hooks: this build has no module with rules of its own, so each offers and changes nothing. */

const none = () => null;
const empty = () => [];

export const GAME_EXTENSION: GameExtension = {
  active: () => false,
  night: () => false,
  controlChits: none,
  edgeLabel: (edge) => edge,
  setupConcealment: none,
  emptyDraft: {} as ModuleSetupDraft,
  setupHexEntries: empty,
  setupUnitEntries: empty,
  setupCounters: none,
  setupCounterHexes: empty,
  setupCounterSides: () => ({ sides: [], why: null }),
  setupCounterPlace: (_env, _side, _key, _hex, _hexside, draft) => draft,
  setupCounterTakeBack: (_key, draft) => draft,
  draftActions: empty,
  fortHexes: none,
  pieceMarks: none,
  badges: {},
  charges: empty,
  cardLines: empty,
  BoardLayer: none,
  yourCall: none,
  phaseEntries: empty,
  moveEntries: empty,
  ccEntries: empty,
  heldUnits: empty,
  vehicleNote: none,
  vehicleStuck: none,
  fireNote: none,
  roadChoice: none,
  renamesCharge: () => false,
  chargeText: () => '',
  logLines: none,
  phaseLabel: none,
  useModuleUi: () => ({ on: false, hud: null, overlay: null, sheet: null, layer: null, onHexClick: () => false, focus: null, panel: null }),
  clockChip: none,
  deadlineText: none,
  victoryText: none,
};
