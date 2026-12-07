/** A lease outlives the worker's 540-second deadline; a killed worker becomes retryable. */
export const AAR_LEASE_MS = 10 * 60_000;
export const AAR_MAX_ATTEMPTS = 6;
export interface AarJob {
  status: 'pending' | 'running' | 'retrying' | 'complete' | 'failed';
  attempts: number;
  dueAt: number;
  lastError?: string;
}
export function claimAarJob(job: AarJob | undefined, now: number): AarJob | null {
  if (job && (job.status === 'complete' || job.status === 'failed' || job.dueAt > now)) return null;
  const attempts = (job?.attempts ?? 0) + 1;
  if (attempts > AAR_MAX_ATTEMPTS) return { status: 'failed', attempts: attempts - 1, dueAt: Number.MAX_SAFE_INTEGER, lastError: 'Worker lease expired after final attempt' };
  return { status: 'running', attempts, dueAt: now + AAR_LEASE_MS };
}
export function failAarJob(job: AarJob, now: number, error: unknown): AarJob {
  return {
    status: job.attempts >= AAR_MAX_ATTEMPTS ? 'failed' : 'retrying',
    attempts: job.attempts,
    dueAt: job.attempts >= AAR_MAX_ATTEMPTS ? Number.MAX_SAFE_INTEGER : now + Math.min(60 * 60_000, 60_000 * 2 ** (job.attempts - 1)),
    lastError: (error instanceof Error ? error.message : String(error)).slice(0, 2000),
  };
}
