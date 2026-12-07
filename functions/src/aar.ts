import { logger } from 'firebase-functions/v2';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { claimAarJob, failAarJob, type AarJob } from './lib/aarJob';
import { onRequest } from 'firebase-functions/v2/https';
import { COL, type AarDoc, type AarPlayer, type MatchDoc } from '@asl/platform';
import { db } from './lib/app';
import { aarDue, aarElo, aarPlayers, composeAar } from './lib/aarDoc';
import { SITE, cardPng, esc, shareText } from './aarCard';

export { aarPlayers } from './lib/aarDoc';

/*
 * After action reports. `writeAarOnMatchCompleted` fires when a match completes (its `private/completed` marker is
 * created): it replays the recording and stores the report whole in aars/{matchId}, in a function of its own with a
 * long timeout and a full CPU. The scoring
 * callables used to write it inline after their transaction, and a 675-action game took the whole 60 s request limit
 * (Cloud Run 504): the result was saved but the report never appeared. A failure here never
 * fails the match; a durable job retries it independently.
 * `aarPage` serves the share link: per-report Open Graph tags for crawlers (then the SPA), and the 1200×630 card image
 * the tags point at.
 */

/** Only completion markers created from this deployment onward enroll in the retry queue. */
export const writeAarOnMatchCompleted = onDocumentCreated({ document: `${COL.matches}/{matchId}/${COL.private}/completed`, timeoutSeconds: 540, memory: '1GiB', retry: true }, async (event) => {
  await writeAar(event.params.matchId);
});

/** Durable, leased, idempotent report generation. Failures remain visible and retryable. */
export async function writeAar(matchId: string, suppliedPlayers?: Record<string, AarPlayer>): Promise<void> {
  const reportRef = db.collection(COL.aars).doc(matchId);
  const jobRef = db.collection('aarJobs').doc(matchId);
  const statusRef = db.collection('aarStatus').doc(matchId);
  const statusOf = (job: AarJob) => ({ status: job.status, attempts: job.attempts });
  const match = (await db.collection(COL.matches).doc(matchId).get()).data() as MatchDoc | undefined;
  if (!aarDue(match)) {
    await db.runTransaction(async (tx) => {
      if ((await tx.get(jobRef)).exists) {
        tx.set(jobRef, { status: 'failed', attempts: 0, dueAt: Number.MAX_SAFE_INTEGER, lastError: 'Match is no longer eligible for a public report' });
        tx.delete(statusRef);
      }
    });
    return;
  }
  const claimed = await db.runTransaction(async (tx) => {
    const [report, saved] = await Promise.all([tx.get(reportRef), tx.get(jobRef)]);
    if (report.exists) {
      if (saved.exists) {
        tx.set(jobRef, { status: 'complete', attempts: (saved.data() as AarJob).attempts, dueAt: Number.MAX_SAFE_INTEGER });
        tx.set(statusRef, { status: 'complete', attempts: (saved.data() as AarJob).attempts });
      }
      return null;
    }
    const claim = claimAarJob(saved.data() as AarJob | undefined, Date.now());
    if (claim) { tx.set(jobRef, claim); tx.set(statusRef, statusOf(claim)); }
    return claim;
  });
  if (!claimed || claimed.status !== 'running') return;
  try {
    const players = suppliedPlayers ?? aarPlayers(match!, match!.result ?? null, await aarElo(db, match!));
    const doc = await composeAar(db, matchId, players);
    if (!doc) throw new Error('Completed match is not ready for its report');
    await db.runTransaction(async (tx) => {
      const [report, job] = await Promise.all([tx.get(reportRef), tx.get(jobRef)]);
      const saved = job.data() as AarJob | undefined;
      if (saved?.attempts !== claimed.attempts || saved.status !== 'running') return;
      if (!report.exists) tx.create(reportRef, doc);
      tx.set(jobRef, { status: 'complete', attempts: claimed.attempts, dueAt: Number.MAX_SAFE_INTEGER });
      tx.set(statusRef, { status: 'complete', attempts: claimed.attempts });
    });
  } catch (e) {
    await db.runTransaction(async (tx) => {
      const saved = (await tx.get(jobRef)).data() as AarJob | undefined;
      if (saved?.attempts === claimed.attempts && saved.status === 'running') {
        const failed = failAarJob(claimed, Date.now(), e);
        tx.set(jobRef, failed);
        tx.set(statusRef, statusOf(failed));
      }
    });
    logger.error('AAR generation failed', { matchId, attempts: claimed.attempts, status: failAarJob(claimed, Date.now(), e).status, error: e instanceof Error ? e.message : String(e) });
  }
}

/** Reconcile only enrolled jobs; this intentionally does not backfill historical matches. */
export const retryAfterActionReports = onSchedule({ schedule: 'every 5 minutes', timeoutSeconds: 540, memory: '2GiB' }, async () => {
  const batch = await db.collection('aarJobs').where('dueAt', '<=', Date.now()).orderBy('dueAt').limit(2).get();
  await Promise.all(batch.docs.map((doc) => writeAar(doc.id)));
});

/**
 * /aar/{matchId}: social crawlers get the report's own metadata, browsers hydrate the SPA at the
 * same URL. /aar/{matchId}/card.png: the share image, rendered from the stored report and cached.
 */
export const aarPage = onRequest({ memory: '512MiB' }, async (req, res) => {
  const parts = req.path.split('/').filter(Boolean);
  const id = parts[0] === 'aar' ? (parts[1] ?? '') : (parts[0] ?? '');
  const wantsCard = parts.at(-1) === 'card.png';
  const doc = /^[A-Za-z0-9_-]{1,64}$/.test(id) ? ((await db.collection(COL.aars).doc(id).get()).data() as AarDoc | undefined) : undefined;
  if (wantsCard) {
    if (!doc) {
      res.set('Cache-Control', 'public, max-age=60').status(404).send('No such report');
      return;
    }
    res.set('Cache-Control', 'public, max-age=3600, s-maxage=604800').type('png').send(cardPng(doc));
    return;
  }
  const { title, description } = doc ? shareText(doc) : { title: 'After action report · Open ASL', description: 'An Open ASL after action report.' };
  const canonical = `${SITE}/aar/${encodeURIComponent(id)}`;
  const image = doc ? `${canonical}/card.png` : `${SITE}/icons/og.png`;
  res.set('Cache-Control', doc ? 'public, max-age=300, s-maxage=86400' : 'public, max-age=60');
  res.status(doc ? 200 : 404).type('html').send(`<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta property="og:type" content="article"><meta property="og:site_name" content="Open ASL"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:image" content="${esc(image)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:url" content="${esc(canonical)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(image)}"><link rel="canonical" href="${esc(canonical)}"></head><body><p>Loading ${esc(title)}…</p><script>fetch('/index.html').then(r=>r.text()).then(html=>{document.open();document.write(html);document.close()})</script></body></html>`);
});
