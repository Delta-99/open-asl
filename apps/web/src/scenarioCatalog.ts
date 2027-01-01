import { listedScenario, scenarioCatalog, type ScenarioCatalogEntry } from '@asl/content';
import type { ScenarioDef } from '@asl/rules';
import { usingEmulators } from './emulators';

/**
 * Development-only scenarios (`devOnly`: the test beds) are listed by a build against the emulators and hidden in
 * production, where the server refuses them too (`prepareScenario`).
 */
export const SHOW_DEV_ONLY = usingEmulators;

/** The atlas this build lists (the lobby's scenario explorer, its listings and hub). */
export const SCENARIO_CATALOG: ScenarioCatalogEntry[] = scenarioCatalog(SHOW_DEV_ONLY);

/** Whether this build lists a scenario. */
export const isListed = (s: Pick<ScenarioDef, 'devOnly'>): boolean => listedScenario(s, SHOW_DEV_ONLY);
