/** Whether this browser can draw WebGL2, which the scenario atlas's MapLibre globe needs. */
export function webgl2Available(doc: Document = document): boolean {
  try {
    return !!doc.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}
