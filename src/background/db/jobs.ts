// ============================================================
// IndexedDB — Job CRUD
// ============================================================

import { getDB } from './index';
import type { Job } from '../../shared/types';

export async function saveJob(job: Job): Promise<number> {
  const db = await getDB();
  if (!job.created_at) job.created_at = Date.now();

  // Check for existing job with same platform ID
  const existing = await db.getFromIndex('jobs', 'job_id_on_platform', job.job_id_on_platform);
  if (existing) {
    // Update existing job's match data
    Object.assign(existing, job, { id: existing.id });
    return db.put('jobs', existing);
  }
  return db.add('jobs', job);
}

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

export async function getJob(id: number): Promise<Job | undefined> {
  const db = await getDB();
  return db.get('jobs', id);
}

export async function getJobByPlatformId(platformId: string): Promise<Job | undefined> {
  const db = await getDB();
  return db.getFromIndex('jobs', 'job_id_on_platform', platformId);
}

export async function getJobsByTier(tier: string, limit = 50): Promise<Job[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('jobs', 'tier', tier);
  return all
    .sort((a, b) => b.match_score - a.match_score)
    .slice(0, limit);
}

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

export async function deleteJob(id: number): Promise<void> {
  const db = await getDB();
  await db.delete('jobs', id);
}
