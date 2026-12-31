import published from '../../../runtime-archive/manifest.json';
import { PRIVATE_RUNTIMES } from './commercial/runtimes';
import { mergeRuntimeManifests, runtimeFileOf } from './runtimeLoader';

/**
 * The recording runtimes this build may load: the published archive's, plus a deployment's private ones. Kept out of the
 * rules bundle itself (`game.ts` does not import it), so an archived runtime's bytes never depend on the manifest.
 */
export const RUNTIME_MANIFEST = mergeRuntimeManifests(published, PRIVATE_RUNTIMES);

/** Where a runtime's module lives, relative to the runtime archive (served as `/runtimes/<file>`). */
export const runtimeFile = (id: string): string => runtimeFileOf(PRIVATE_RUNTIMES, id);
