// ============================================================
// IndexedDB — Application Tracker CRUD
// ============================================================

import { getDB } from './index';
import type { Application } from '../../shared/types';

export async function upsertApplication(app: Application): Promise<number> {
  const db = await getDB();
  app.updated_at = Date.now();

  const existing = await db.getFromIndex('applications', 'job_id', app.job_id);
  if (existing) {
    Object.assign(existing, app, { id: existing.id });
    return db.put('applications', existing);
  }

  if (!app.created_at) app.created_at = Date.now();
  return db.add('applications', app);
}

export async function getAllApplications(): Promise<Application[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('applications', 'updated_at');
  return all.reverse();
}

export async function getApplicationByJobId(jobId: number): Promise<Application | undefined> {
  const db = await getDB();
  return db.getFromIndex('applications', 'job_id', jobId);
}

export async function getStats() {
  const db = await getDB();
  const all = await db.getAll('applications');
  const jobs = await db.getAll('jobs');

  return {
    totalJobs: jobs.length,
    totalMatches: jobs.filter(j => j.tier !== 'excluded').length,
    valueCount: jobs.filter(j => j.tier === 'value').length,
    practiceCount: jobs.filter(j => j.tier === 'practice').length,
    appliedCount: all.filter(a => a.status !== 'pending').length,
    hrViewed: all.filter(a => a.status === 'hr_viewed' || a.status === 'interviewed' || a.status === 'offered').length,
    offers: all.filter(a => a.status === 'offered').length,
  };
}
