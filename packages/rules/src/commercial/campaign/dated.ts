import type { GameState } from '@asl/engine';
import type { Statics } from '../../common/statics';

/** A Campaign Game's statics: the scenario itself, as no Campaign Game ships with this build. */
export const campaignStatics = (s: Statics, _state?: GameState): Statics => s;
