import { describe, expect, it } from 'vitest';
import { AAR_LEASE_MS, AAR_MAX_ATTEMPTS, claimAarJob, failAarJob } from '../src/lib/aarJob';

describe('AAR recovery', () => {
  it('leases work, excludes duplicates, and recovers a killed worker', () => {
    const job = claimAarJob(undefined, 0)!;
    expect(job.attempts).toBe(1);
    expect(claimAarJob(job, 1)).toBeNull();
    expect(claimAarJob(job, AAR_LEASE_MS)?.attempts).toBe(2);
  });
  it('backs off failures and eventually stops retrying', () => {
    let now = 0;
    let job = claimAarJob(undefined, now)!;
    for (let i = 1; i <= AAR_MAX_ATTEMPTS; i++) {
      job = failAarJob(job, now, new Error('rules unavailable'));
      expect(job.lastError).toBe('rules unavailable');
      expect(claimAarJob(job, now)).toBeNull();
      now = job.dueAt;
      if (i < AAR_MAX_ATTEMPTS) job = claimAarJob(job, now)!;
    }
    expect(job.status).toBe('failed');
    expect(claimAarJob(job, now + AAR_LEASE_MS)).toBeNull();
  });
  it('does not retry completed reports and terminates repeated worker crashes', () => {
    expect(claimAarJob({ status: 'complete', attempts: 1, dueAt: 0 }, 1)).toBeNull();
    expect(claimAarJob({ status: 'running', attempts: AAR_MAX_ATTEMPTS, dueAt: 1 }, 2)?.status).toBe('failed');
  });
});
