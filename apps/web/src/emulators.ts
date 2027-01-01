/**
 * Whether this build talks to the local emulator suite: with no VITE_FIREBASE_* config the app targets the emulators under
 * the "demo-asl-web" project. Set VITE_USE_EMULATORS=false (and the real config) to point a dev build at production. Kept
 * apart from firebase.ts so a module may read it without starting Firebase.
 */
const env = import.meta.env;
export const firebaseProjectId: string = env.VITE_FIREBASE_PROJECT_ID ?? 'demo-asl-web';
export const usingEmulators: boolean = env.VITE_USE_EMULATORS !== 'false' && (!!env.DEV || firebaseProjectId.startsWith('demo-'));
