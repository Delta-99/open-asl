import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * firestore.rules against the local Firestore emulator (`pnpm dev` or `pnpm emulators`), under a
 * project of its own so the dev data is untouched. Skipped when no emulator is listening.
 */
const HOST = 'http://127.0.0.1:8080';
const RULES = readFileSync(new URL('../../../firestore.rules', import.meta.url), 'utf8');

/** An unsigned ID token as the emulator accepts it, issued for `aud` with these claims. */
function token(aud: string, claims: Record<string, unknown>): string {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: `https://securetoken.google.com/${aud}`, aud, iat: now, exp: now + 3600, auth_time: now, sub: 'u1', user_id: 'u1', firebase: { sign_in_provider: 'password', identities: {} }, ...claims })}.`;
}

const up = await fetch(HOST).then(() => true, () => false);

describe.skipIf(!up)('firestore.rules', () => {
  /** Read a lobby chat's messages in `project` as a member with these claims; true when allowed. */
  async function canRead(project: string, channel: string, claims: Record<string, unknown> = {}): Promise<boolean> {
    await fetch(`${HOST}/emulator/v1/projects/${project}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: RULES }] } }) });
    const res = await fetch(`${HOST}/v1/projects/${project}/databases/(default)/documents/chatChannels/${channel}/messages`, { headers: { authorization: `Bearer ${token(project, { member: true, ...claims })}` } });
    return res.status === 200;
  }

  beforeAll(async () => {
    // Not a demo- project, as production is not: there the Full ASL chat needs the admin claim.
    expect(await canRead('rules-test-prod', 'lobby_starter-kit')).toBe(true);
  });

  it('keeps the Full ASL lobby chat behind the development gate', async () => {
    expect(await canRead('rules-test-prod', 'lobby_full-asl')).toBe(false);
    expect(await canRead('rules-test-prod', 'lobby_full-asl', { admin: true })).toBe(true);
    expect(await canRead('demo-rules-test', 'lobby_full-asl')).toBe(true);
    expect(await canRead('rules-test-prod', 'lobby_other')).toBe(false);
  });

  it("lets a player set their own interface language, to one the app offers, and nothing else of their record", async () => {
    const project = 'demo-rules-language';
    await fetch(`${HOST}/emulator/v1/projects/${project}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: RULES }] } }) });
    const root = `projects/${project}/databases/(default)/documents`;
    for (const uid of ['u1', 'u2']) {
      await fetch(`${HOST}/v1/${root}/users/${uid}`, { method: 'PATCH', headers: { authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { displayName: { stringValue: uid }, xp: { integerValue: '0' } } }) });
    }
    /** The player u1 writes `fields` to `uid`'s record, as updateDoc does; the HTTP status. */
    const write = async (uid: string, fields: Record<string, unknown>) => {
      const mask = Object.keys(fields).map((f) => `updateMask.fieldPaths=${f}`).join('&');
      const res = await fetch(`${HOST}/v1/${root}/users/${uid}?${mask}&currentDocument.exists=true`, { method: 'PATCH', headers: { authorization: `Bearer ${token(project, { member: true })}` }, body: JSON.stringify({ fields }) });
      return res.status;
    };
    for (const language of ['fr', 'fr-integral', 'it', 'es', 'de', 'ja', 'en']) {
      expect(await write('u1', { interfaceLanguage: { stringValue: language } }), language).toBe(200);
    }
    expect(await write('u1', { interfaceLanguage: { stringValue: 'pt' } })).toBe(403);
    expect(await write('u1', { interfaceLanguage: { integerValue: '1' } })).toBe(403);
    expect(await write('u1', { interfaceLanguage: { stringValue: 'en' }, xp: { integerValue: '9999' } })).toBe(403);
    expect(await write('u2', { interfaceLanguage: { stringValue: 'fr' } })).toBe(403);
  });

  it("lets a player keep the atlas switch for unowned modules on their record, as a true or false only", async () => {
    const project = 'demo-rules-atlas-owned';
    await fetch(`${HOST}/emulator/v1/projects/${project}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: RULES }] } }) });
    const root = `projects/${project}/databases/(default)/documents`;
    for (const uid of ['u1', 'u2']) {
      await fetch(`${HOST}/v1/${root}/users/${uid}`, { method: 'PATCH', headers: { authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { displayName: { stringValue: uid }, xp: { integerValue: '0' } } }) });
    }
    const write = async (uid: string, fields: Record<string, unknown>) => {
      const mask = Object.keys(fields).map((f) => `updateMask.fieldPaths=${f}`).join('&');
      const res = await fetch(`${HOST}/v1/${root}/users/${uid}?${mask}&currentDocument.exists=true`, { method: 'PATCH', headers: { authorization: `Bearer ${token(project, { member: true })}` }, body: JSON.stringify({ fields }) });
      return res.status;
    };
    expect(await write('u1', { atlasHideUnowned: { booleanValue: true } })).toBe(200);
    expect(await write('u1', { atlasHideUnowned: { booleanValue: false } })).toBe(200);
    expect(await write('u1', { atlasHideUnowned: { stringValue: 'yes' } })).toBe(403);
    expect(await write('u1', { atlasHideUnowned: { booleanValue: true }, xp: { integerValue: '9999' } })).toBe(403);
    expect(await write('u2', { atlasHideUnowned: { booleanValue: true } })).toBe(403);
  });

  it('lets the client re-send a hotseat action it already stored (a lost acknowledgement), but never change one', async () => {
    const project = 'demo-rules-resend';
    await fetch(`${HOST}/emulator/v1/projects/${project}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: RULES }] } }) });
    const root = `projects/${project}/databases/(default)/documents`;
    const match = `${root}/matches/m1`;
    await fetch(`${HOST}/v1/${match}`, { method: 'PATCH', headers: { authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { mode: { stringValue: 'hotseat' }, createdBy: { stringValue: 'u1' }, status: { stringValue: 'active' }, actionCount: { integerValue: '0' } } }) });
    // The batch the client writes for each action: the action and the match's count.
    const commit = async (json: string, uid = 'u1') => {
      const writes = [
        { update: { name: `${match}/actions/000001`, fields: { seq: { integerValue: '1' }, json: { stringValue: json } } }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] },
        { update: { name: match, fields: { actionCount: { integerValue: '1' } } }, updateMask: { fieldPaths: ['actionCount'] }, currentDocument: { exists: true } },
      ];
      const auth = `Bearer ${token(project, { member: true, sub: uid, user_id: uid })}`;
      return (await fetch(`${HOST}/v1/${root}:commit`, { method: 'POST', headers: { authorization: auth, 'content-type': 'application/json' }, body: JSON.stringify({ writes }) })).status;
    };
    expect(await commit('{"type":"endPhase"}')).toBe(200);
    expect(await commit('{"type":"endPhase"}')).toBe(200);
    expect(await commit('{"type":"move.end"}')).toBe(403);
    expect(await commit('{"type":"endPhase"}', 'u2')).toBe(403);
  });

  it("lets only a computer game's recording carry the bot's version on a move", async () => {
    const project = 'rules-test-actions';
    await fetch(`${HOST}/emulator/v1/projects/${project}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: RULES }] } }) });
    const docs = `${HOST}/v1/projects/${project}/databases/(default)/documents`;
    // Fresh matches each run: the emulator keeps the last run's actions, and an action is never rewritten.
    const run = Date.now().toString(36);
    for (const mode of ['computer', 'hotseat']) {
      const fields = { mode: { stringValue: mode }, createdBy: { stringValue: 'u1' }, status: { stringValue: 'active' }, playerIds: { arrayValue: { values: [{ stringValue: 'u1' }] } } };
      await fetch(`${docs}/matches/${mode}-${run}`, { method: 'PATCH', headers: { authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
    }
    const append = async (mode: string, seq: number, bot: boolean) => {
      const fields = { seq: { integerValue: String(seq) }, json: { stringValue: '{}' }, ...(bot ? { bot: { mapValue: { fields: { version: { stringValue: 'abc1234' }, ms: { integerValue: '120' } } } } } : {}) };
      const res = await fetch(`${docs}/matches/${mode}-${run}/actions?documentId=${String(seq).padStart(6, '0')}`, { method: 'POST', headers: { authorization: `Bearer ${token(project, { member: true })}` }, body: JSON.stringify({ fields }) });
      return res.status === 200;
    };
    expect(await append('computer', 1, false)).toBe(true);
    expect(await append('computer', 2, true)).toBe(true);
    expect(await append('hotseat', 1, false)).toBe(true);
    expect(await append('hotseat', 2, true)).toBe(false);
  });

  it('keeps a seat\'s window mode, standing orders and early answers from the other seat and from any view (A12.1 footnote 18)', async () => {
    const project = 'rules-test-czprefs';
    await fetch(`${HOST}/emulator/v1/projects/${project}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: RULES }] } }) });
    const docs = `${HOST}/v1/projects/${project}/databases/(default)/documents`;
    const match = `matches/cz-${Date.now().toString(36)}`;
    const owner = { authorization: 'Bearer owner' };
    const seat = (uid: string) => ({ mapValue: { fields: { uid: { stringValue: uid } } } });
    const fields = { mode: { stringValue: 'online' }, model: { stringValue: 'views' }, status: { stringValue: 'active' }, visibility: { stringValue: 'public' }, playerIds: { arrayValue: { values: [{ stringValue: 'p1' }, { stringValue: 'p2' }] } }, seats: { mapValue: { fields: { ru: seat('p1'), ge: seat('p2') } } } };
    await fetch(`${docs}/${match}`, { method: 'PATCH', headers: owner, body: JSON.stringify({ fields }) });
    await fetch(`${docs}/${match}/private/czWindow`, { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: { seq: { integerValue: '3' }, side: { stringValue: 'ru' } } }) });
    const as = (uid: string) => ({ authorization: `Bearer ${token(project, { member: true, sub: uid, user_id: uid })}`, 'content-type': 'application/json' });
    const read = async (path: string, uid: string) => (await fetch(`${docs}/${path}`, { headers: as(uid) })).status === 200;
    const write = async (path: string, uid: string, f: Record<string, unknown>) => (await fetch(`${docs}/${path}`, { method: 'PATCH', headers: as(uid), body: JSON.stringify({ fields: f }) })).status === 200;
    const prefs = { mode: { stringValue: 'ask' }, orders: { mapValue: { fields: { q1: { mapValue: { fields: { strip: { booleanValue: false } } } } } } } };
    // The seat writes and reads its own; the other seat neither reads nor writes it.
    expect(await write(`${match}/seatPrefs/ru`, 'p1', prefs)).toBe(true);
    expect(await read(`${match}/seatPrefs/ru`, 'p1')).toBe(true);
    expect(await read(`${match}/seatPrefs/ru`, 'p2')).toBe(false);
    expect(await write(`${match}/seatPrefs/ru`, 'p2', prefs)).toBe(false);
    expect(await read(`${match}/seatPrefs/ru`, 'x1')).toBe(false);
    // Only the two modes, and nothing else in the document.
    expect(await write(`${match}/seatPrefs/ru`, 'p1', { mode: { stringValue: 'peek' } })).toBe(false);
    expect(await write(`${match}/seatPrefs/ru`, 'p1', { ...prefs, choice: { stringValue: 'x' } })).toBe(false);
    // An early answer is the server's until the window closes: no seat reads it, its own included, and none writes it.
    expect(await read(`${match}/private/czWindow`, 'p1')).toBe(false);
    expect(await read(`${match}/private/czWindow`, 'p2')).toBe(false);
    expect(await write(`${match}/private/czWindow`, 'p1', { seq: { integerValue: '3' } })).toBe(false);
  });

  it("opens a live match whole to a commentator, and keeps the commentators' room from the match's players", async () => {
    const project = 'rules-test-commentators';
    await fetch(`${HOST}/emulator/v1/projects/${project}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: RULES }] } }) });
    const docs = `${HOST}/v1/projects/${project}/databases/(default)/documents`;
    const run = Date.now().toString(36);
    const match = `matches/live-${run}`;
    const owner = { authorization: 'Bearer owner' };
    // A private online match being played on the views model: its recording and seed are closed to everyone at the table.
    const fields = { mode: { stringValue: 'online' }, model: { stringValue: 'views' }, status: { stringValue: 'active' }, visibility: { stringValue: 'private' }, playerIds: { arrayValue: { values: [{ stringValue: 'p1' }, { stringValue: 'p2' }] } } };
    await fetch(`${docs}/${match}`, { method: 'PATCH', headers: owner, body: JSON.stringify({ fields }) });
    await fetch(`${docs}/${match}/actions/000001`, { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: { seq: { integerValue: '1' }, json: { stringValue: '{}' } } }) });
    await fetch(`${docs}/${match}/private/game`, { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: { seed: { stringValue: 's' } } }) });
    const as = (uid: string, ss: boolean, member = true) => ({ authorization: `Bearer ${token(project, { member, sub: uid, user_id: uid, ...(ss ? { superSpectator: true } : {}) })}` });
    const read = async (path: string, uid: string, ss: boolean) => (await fetch(`${docs}/${path}`, { headers: as(uid, ss) })).status === 200;
    const write = async (path: string, uid: string, ss: boolean, f: Record<string, unknown>) =>
      (await fetch(`${docs}/${path}`, { method: 'PATCH', headers: { ...as(uid, ss), 'content-type': 'application/json' }, body: JSON.stringify({ fields: f }) })).status === 200;

    // The commentator reads the match, its recording and its seed; a player reads neither recording nor seed while it is live.
    expect(await read(match, 'c1', true)).toBe(true);
    expect(await read(`${match}/actions/000001`, 'c1', true)).toBe(true);
    expect(await read(`${match}/private/game`, 'c1', true)).toBe(true);
    expect(await read(`${match}/actions/000001`, 'p1', false)).toBe(false);
    expect(await read(`${match}/private/game`, 'p1', false)).toBe(false);
    expect(await read(`${match}/private/game`, 'x1', false)).toBe(false);
    // A player who also holds the claim reads neither: their opponent's hidden units and the dice to come stay closed.
    expect(await read(`${match}/actions/000001`, 'p1', true)).toBe(false);
    expect(await read(`${match}/private/game`, 'p1', true)).toBe(false);
    expect(await read(match, 'p1', true)).toBe(true);
    // The claim on an account that is not (or no longer) a member opens nothing.
    const outsider = async (path: string) => (await fetch(`${docs}/${path}`, { headers: as('c9', true, false) })).status === 200;
    expect(await outsider(match)).toBe(false);
    expect(await outsider(`${match}/actions/000001`)).toBe(false);
    expect(await outsider(`${match}/private/game`)).toBe(false);
    // Nobody writes the recording or the seed, commentator or not.
    expect(await write(`${match}/private/game`, 'c1', true, { seed: { stringValue: 'mine' } })).toBe(false);
    expect(await write(`${match}/actions/000002`, 'c1', true, { seq: { integerValue: '2' }, json: { stringValue: '{}' } })).toBe(false);

    // The room: commentators write and read it; a player cannot, even one holding the claim in their own match.
    const ping = { uid: { stringValue: 'c1' }, hex: { stringValue: 'tC4' }, n: { integerValue: '1' }, color: { integerValue: '0' } };
    expect(await write(`${match}/ssPings/c1`, 'c1', true, ping)).toBe(true);
    expect(await read(`${match}/ssPings/c1`, 'c2', true)).toBe(true);
    expect(await read(`${match}/ssPings/c1`, 'p1', false)).toBe(false);
    expect(await read(`${match}/ssPings/c1`, 'p1', true)).toBe(false);
    expect(await write(`${match}/ssPings/p1`, 'p1', true, { ...ping, uid: { stringValue: 'p1' } })).toBe(false);
    // A commentator writes only their own ping and member docs.
    expect(await write(`${match}/ssPings/c2`, 'c1', true, ping)).toBe(false);
    const stroke = { uid: { stringValue: 'c1' }, color: { integerValue: '0' }, width: { integerValue: '4' }, epoch: { integerValue: '0' }, points: { arrayValue: { values: [{ integerValue: '1' }, { integerValue: '2' }] } } };
    expect(await write(`${match}/ssStrokes/s1`, 'c1', true, stroke)).toBe(true);
    expect(await read(`${match}/ssStrokes/s1`, 'p2', false)).toBe(false);
    const room = { cursor: { stringValue: 'live' }, virtual: { nullValue: null }, show: { mapValue: { fields: {} } }, epoch: { integerValue: '1' }, check: { nullValue: null }, heat: { nullValue: null }, play: { stringValue: 'c1' }, speed: { integerValue: '2' }, by: { stringValue: 'c1' } };
    expect(await write(`${match}/ssRoom/state`, 'c1', true, room)).toBe(true);
    expect(await read(`${match}/ssRoom/state`, 'c2', true)).toBe(true);
    expect(await read(`${match}/ssRoom/state`, 'p1', false)).toBe(false);
    expect(await write(`${match}/ssRoom/state`, 'c1', true, { ...room, extra: { stringValue: 'x' } })).toBe(false);
    // Anyone without the claim is outside the room: no reads, no writes, in any of its collections.
    for (const path of ['ssRoom/state', 'ssMembers/c1', 'ssPings/c1', 'ssStrokes/s1']) {
      expect(await read(`${match}/${path}`, 'x1', false)).toBe(false);
      expect(await read(`${match}/${path}`, 'p2', true)).toBe(false);
    }
    expect(await write(`${match}/ssRoom/state`, 'x1', false, { ...room, by: { stringValue: 'x1' } })).toBe(false);
    expect(await write(`${match}/ssStrokes/s2`, 'x1', false, { ...stroke, uid: { stringValue: 'x1' } })).toBe(false);
    expect(await write(`${match}/ssMembers/x1`, 'x1', false, { uid: { stringValue: 'x1' }, name: { stringValue: 'x' }, color: { integerValue: '0' } })).toBe(false);
    // A commentator cannot write the room in another's name.
    expect(await write(`${match}/ssRoom/state`, 'c1', true, { ...room, by: { stringValue: 'c2' } })).toBe(false);
  });

  it('keeps the recording and seed closed to the table while a match is staged or postponed, and opens it once over', async () => {
    const project = 'rules-test-live-statuses';
    await fetch(`${HOST}/emulator/v1/projects/${project}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: RULES }] } }) });
    const docs = `${HOST}/v1/projects/${project}/databases/(default)/documents`;
    const run = Date.now().toString(36);
    const owner = { authorization: 'Bearer owner' };
    const as = (uid: string) => ({ authorization: `Bearer ${token(project, { member: true, sub: uid, user_id: uid })}` });
    for (const status of ['staged', 'postponed', 'complete']) {
      const match = `matches/${status}-${run}`;
      const fields = { mode: { stringValue: 'online' }, model: { stringValue: 'views' }, status: { stringValue: status }, visibility: { stringValue: 'public' }, playerIds: { arrayValue: { values: [{ stringValue: 'p1' }, { stringValue: 'p2' }] } } };
      await fetch(`${docs}/${match}`, { method: 'PATCH', headers: owner, body: JSON.stringify({ fields }) });
      await fetch(`${docs}/${match}/actions/000001`, { method: 'PATCH', headers: owner, body: JSON.stringify({ fields: { seq: { integerValue: '1' }, json: { stringValue: '{}' } } }) });
      const open = (await fetch(`${docs}/${match}/actions/000001`, { headers: as('p1') })).status === 200;
      expect(open, status).toBe(status === 'complete');
    }
  });

  it('holds the full view back from commentators where a "?" or a hidden unit can be in play, and keeps every seat to its own view (A12.1 footnote 18)', async () => {
    const project = 'rules-test-full-view';
    await fetch(`${HOST}/emulator/v1/projects/${project}:securityRules`, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: RULES }] } }) });
    const docs = `${HOST}/v1/projects/${project}/databases/(default)/documents`;
    const run = Date.now().toString(36);
    const owner = { authorization: 'Bearer owner', 'content-type': 'application/json' };
    const put = (path: string, fields: Record<string, unknown>) => fetch(`${docs}/${path}`, { method: 'PATCH', headers: owner, body: JSON.stringify({ fields }) });
    const int = (n: number) => ({ integerValue: String(n) });
    const str = (v: string) => ({ stringValue: v });
    const as = (uid: string, ss: boolean) => ({ authorization: `Bearer ${token(project, { member: true, sub: uid, user_id: uid, ...(ss ? { superSpectator: true } : {}) })}`, 'content-type': 'application/json' });
    const read = async (path: string, uid: string, ss = false) => (await fetch(`${docs}/${path}`, { headers: as(uid, ss) })).status === 200;
    /** The room's steps between two action counts, as its client asks for them; null when refused. */
    const steps = async (match: string, uid: string, ss: boolean, after: number, through: number): Promise<number[] | null> => {
      const f = (op: string, n: number) => ({ fieldFilter: { field: { fieldPath: 'seq' }, op, value: int(n) } });
      const body = { structuredQuery: { from: [{ collectionId: 'steps' }], where: { compositeFilter: { op: 'AND', filters: [f('GREATER_THAN', after), f('LESS_THAN_OR_EQUAL', through)] } }, orderBy: [{ field: { fieldPath: 'seq' } }] } };
      const res = await fetch(`${docs}/${match}/views/room:runQuery`, { method: 'POST', headers: as(uid, ss), body: JSON.stringify(body) });
      if (res.status !== 200) return null;
      return ((await res.json()) as { document?: { fields: { seq: { integerValue: string } } } }[]).filter((x) => x.document).map((x) => Number(x.document!.fields.seq.integerValue));
    };
    const seats = { mapValue: { fields: { ru: { mapValue: { fields: { uid: str('p1') } } }, ge: { mapValue: { fields: { uid: str('p2') } } } } } };
    const playerIds = { arrayValue: { values: [str('p1'), str('p2')] } };
    const served = `matches/served-${run}`;
    const plain = `matches/plain-${run}`;
    const base = { mode: str('online'), model: str('views'), status: str('active'), visibility: str('public'), playerIds, seats };
    await put(served, { ...base, roomServed: { booleanValue: true } });
    await put(plain, base);
    for (const m of [served, plain]) {
      await put(`${m}/actions/000001`, { seq: int(1), json: str('{}') });
      await put(`${m}/private/game`, { seed: str('s') });
      for (const v of ['ru', 'ge', 'public']) {
        await put(`${m}/views/${v}`, { seq: int(4), json: str('{}') });
        await put(`${m}/views/${v}/steps/000001`, { seq: int(1), json: str('[]') });
      }
    }
    // Released through action 2; actions 3 and 4 (the Player Turn in progress) are written but held.
    await put(`${served}/views/room`, { seq: int(2), held: str('concealment'), rewinds: int(0) });
    for (let k = 0; k <= 4; k++) await put(`${served}/views/room/steps/${String(k).padStart(6, '0')}`, { seq: int(k), json: str('[]') });

    // The commentator reads the released steps and the release mark, never a held step, nor the live recording or seed.
    expect(await read(`${served}/views/room`, 'c1', true)).toBe(true);
    expect(await read(`${served}/views/room/steps/000002`, 'c1', true)).toBe(true);
    expect(await read(`${served}/views/room/steps/000003`, 'c1', true)).toBe(false);
    expect(await read(`${served}/views/room/steps/000009`, 'c1', true)).toBe(false);
    expect(await steps(served, 'c1', true, -1, 2)).toEqual([0, 1, 2]);
    expect(await steps(served, 'c1', true, 0, 2)).toEqual([1, 2]);
    expect(await steps(served, 'c1', true, 2, 4)).toBeNull();
    expect(await read(`${served}/actions/000001`, 'c1', true)).toBe(false);
    expect(await read(`${served}/private/game`, 'c1', true)).toBe(false);
    // Nor a seat's view: the room's sides are worked out from the full view it has.
    expect(await read(`${served}/views/ru`, 'c1', true)).toBe(false);
    expect(await read(`${served}/views/ge/steps/000001`, 'c1', true)).toBe(false);
    // The release reaching a step opens it.
    await put(`${served}/views/room`, { seq: int(4), held: { nullValue: null }, rewinds: int(0) });
    expect(await read(`${served}/views/room/steps/000003`, 'c1', true)).toBe(true);
    expect(await steps(served, 'c1', true, 2, 4)).toEqual([3, 4]);

    // The match's players read neither the full view nor the room, claim or no claim.
    for (const uid of ['p1', 'p2']) for (const ss of [false, true]) {
      expect(await read(`${served}/views/room`, uid, ss)).toBe(false);
      expect(await read(`${served}/views/room/steps/000001`, uid, ss)).toBe(false);
      expect(await steps(served, uid, ss, -1, 2)).toBeNull();
      expect(await read(`${served}/ssRoom/state`, uid, ss)).toBe(false);
    }
    // Nor does anyone without the claim.
    expect(await read(`${served}/views/room`, 'x1')).toBe(false);
    expect(await read(`${served}/views/room/steps/000001`, 'x1')).toBe(false);

    // A seat reads its own view and the public one, never the other seat's, the seed or the live recording.
    for (const m of [served, plain]) {
      expect(await read(`${m}/views/ru`, 'p1')).toBe(true);
      expect(await read(`${m}/views/ru/steps/000001`, 'p1')).toBe(true);
      expect(await read(`${m}/views/public`, 'p1')).toBe(true);
      expect(await read(`${m}/views/ge`, 'p1')).toBe(false);
      expect(await read(`${m}/views/ge/steps/000001`, 'p1')).toBe(false);
      expect(await read(`${m}/views/ru`, 'p2')).toBe(false);
      expect(await read(`${m}/private/game`, 'p1')).toBe(false);
      expect(await read(`${m}/actions/000001`, 'p1')).toBe(false);
      expect(await read(`${m}/actions/000001`, 'p2', true)).toBe(false);
    }

    // Where nothing can be hidden the room replays the live recording with the seed, as before.
    expect(await read(`${plain}/actions/000001`, 'c1', true)).toBe(true);
    expect(await read(`${plain}/private/game`, 'c1', true)).toBe(true);
    expect(await read(`${plain}/views/room`, 'c1', true)).toBe(false);

    // Once the match is over the recording and the seed open to the room as to everyone (replays, reports).
    await put(served, { ...base, roomServed: { booleanValue: true }, status: str('complete') });
    expect(await read(`${served}/actions/000001`, 'c1', true)).toBe(true);
    expect(await read(`${served}/private/game`, 'c1', true)).toBe(true);
  });
});
