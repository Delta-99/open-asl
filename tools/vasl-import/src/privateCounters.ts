/**
 * Counters the VASL module draws that only a module kept outside the public repo uses (publish/PRIVATE.md): the import
 * never writes them to the public counter definitions or art manifest, a full import or a markers-only rerun alike.
 */
export const PRIVATE_COUNTERS: readonly string[] = ['ch.M81sbr', 'ch.M81M1', 'ja.AA75'];

/** Drops the private counters from an import's definitions and images, in place. */
export function dropPrivateCounters<T extends { counters: Record<string, unknown>; images: Record<string, unknown> }>(result: T): T {
  for (const id of PRIVATE_COUNTERS) {
    delete result.counters[id];
    delete result.images[id];
  }
  return result;
}
