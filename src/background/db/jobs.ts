// ============================================================
// IndexedDB — Job CRUD
// ============================================================

import { getDB } from './index';
import type { Job } from '../../shared/types';

/**
 * Save a single job. If a job with the same platform ID already exists,
 * its fields are merged with the incoming data (existing `id` is preserved).
 *
 * @param job - The job object to persist.
 * @returns The `id` of the inserted or updated record.
 */
export async function saveJob(job: Job): Promise<number> {
  const db = await getDB();
  if (!job.created_at) job.created_at = Date.now();

  // Check for existing job with same platform ID
  const existing = await db.getFromIndex('jobs', 'job_id_on_platform', job.job_id_on_platform);
  if (existing) {
    // Update existing job's match data
    Object.assign(existing, job, { id: existing.id });
    return db.put('jobs', existing) as Promise<number>;
  }
  return db.add('jobs', job) as Promise<number>;
}

/**
 * Persist an array of jobs in a single readwrite transaction.
 * For each entry, an existing record with the same platform ID is
 * updated (existing `id` is kept); otherwise a new record is added.
 *
 * @param jobs - Array of job objects to save.
 * @returns A promise that resolves once the transaction completes.
 */
export async function saveJobs(jobs: Job[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('jobs', 'readwrite');
  for (const job of jobs) {
    if (!job.created_at) job.created_at = Date.now();
    const existing = await tx.store.index('job_id_on_platform').get(job.job_id_on_platform);
    if (existing) {
      Object.assign(existing, job, { id: existing.id });
      await tx.store.put(existing);
    } else {
      await tx.store.add(job);
    }
  }
  await tx.done;
}

/**
 * Retrieve a single job by its primary-key `id`.
 *
 * @param id - The numeric primary key of the job.
 * @returns The matching `Job` object, or `undefined` if not found.
 */
export async function getJob(id: number): Promise<Job | undefined> {
  const db = await getDB();
  return db.get('jobs', id);
}

/**
 * Look up a job by its platform-specific identifier.
 *
 * @param platformId - The job's unique ID on the remote platform.
 * @returns The matching `Job` object, or `undefined` if not found.
 */
export async function getJobByPlatformId(platformId: string): Promise<Job | undefined> {
  const db = await getDB();
  return db.getFromIndex('jobs', 'job_id_on_platform', platformId);
}

/**
 * Fetch jobs belonging to a given tier, sorted by match score
 * descending and capped at `limit`.
 *
 * @param tier  - The tier label to filter by.
 * @param limit - Maximum number of jobs to return (default 50).
 * @returns An array of `Job` objects, highest match score first.
 */
export async function getJobsByTier(tier: string, limit = 50): Promise<Job[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('jobs', 'tier', tier);
  return all.sort((a, b) => b.match_score - a.match_score).slice(0, limit);
}

/**
 * Retrieve a filtered, sorted, and paginated list of jobs.
 *
 * Filters are applied in priority order: `tier` first, then
 * `resumeId`, then a catch-all by creation date.  Results are
 * always sorted by `match_score` descending.
 *
 * @param filters - Optional filters object:
 *   - `tier`     – Filter jobs by tier label.
 *   - `resumeId` – Filter jobs associated with a given resume.
 *   - `offset`   – Number of rows to skip (default 0).
 *   - `limit`    – Max rows to return (default 20).
 * @returns An object containing the paginated `jobs` array and
 *          the unfiltered `total` count.
 */
export async function getMatches(filters?: {
  tier?: string;
  resumeId?: number;
  offset?: number;
  limit?: number;
}): Promise<{ jobs: Job[]; total: number }> {
  const db = await getDB();
  let all: Job[];

  if (filters?.tier) {
    all = await db.getAllFromIndex('jobs', 'tier', filters.tier);
  } else if (filters?.resumeId) {
    all = await db.getAllFromIndex('jobs', 'resume_id', filters.resumeId);
  } else {
    all = await db.getAllFromIndex('jobs', 'created_at');
  }

  // Sort by match_score desc
  all.sort((a, b) => b.match_score - a.match_score);

  const total = all.length;
  const offset = filters?.offset ?? 0;
  const limit = filters?.limit ?? 20;
  return { jobs: all.slice(offset, offset + limit), total };
}

/**
 * Delete a job by its primary-key `id`.
 *
 * @param id - The numeric primary key of the job to remove.
 * @returns A promise that resolves once the deletion is committed.
 */
export async function deleteJob(id: number): Promise<void> {
  const db = await getDB();
  await db.delete('jobs', id);
}
