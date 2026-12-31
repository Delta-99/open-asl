// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

/*
 * The Lobby roster keys each player by uid. A public profile record read without its `uid` field (an older or hand-made
 * record) still lists under the uid its presence was found at, so every row has its key.
 */
const fake = vi.hoisted(() => ({ now: Date.now() }));
vi.mock('firebase/database', () => ({
  ref: (_db: unknown, path: string) => path,
  onValue: (path: string, next: (snap: { val: () => unknown }) => void) => {
    next({ val: () => (path === 'presence' ? { u1: { c1: { at: fake.now, area: 'lobby' } }, u2: { c1: { at: fake.now, area: 'lobby' } } } : 0) });
    return () => {};
  },
}));
vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, _col: string, uid: string) => uid,
  onSnapshot: (uid: string, next: (snap: { data: () => unknown }) => void) => {
    next({ data: () => ({ nickname: uid === 'u1' ? 'Ann' : 'Bob', nicknameNormalized: uid, xp: 0 }) });
    return () => {};
  },
}));
vi.mock('../src/firebase', () => ({ db: {}, realtime: {} }));
import { useLobbyUsers } from '../src/lobby-v2/LobbyUsers';

let root: Root | null = null;
afterEach(() => { act(() => root?.unmount()); root = null; });

describe('the Lobby roster', () => {
  it('lists a profile read without its uid field under the uid of its presence', () => {
    let seen: { uid?: string; nickname: string }[] = [];
    const Probe = () => { seen = useLobbyUsers().players; return null; };
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const el = document.createElement('div');
    act(() => { root = createRoot(el); root.render(createElement(Probe)); });
    expect(seen.map((p) => [p.uid, p.nickname])).toEqual([['u1', 'Ann'], ['u2', 'Bob']]);
  });
});
