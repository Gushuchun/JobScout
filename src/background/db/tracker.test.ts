import { describe, it, expect, beforeEach } from 'vitest';
import { getDB } from '../db/index';
import { upsertApplication, getAllApplications, getApplicationByJobId } from '../db/tracker';
import type { Application } from '../../shared/types';

const makeApp = (overrides?: Partial<Application>): Application => ({
  job_id: 1,
  status: 'pending',
  created_at: Date.now(),
  updated_at: Date.now(),
  ...overrides,
});

describe('TrackerDB', () => {
  beforeEach(async () => {
    const db = await getDB();
    await db.clear('applications');
  });

  it('upserts a new application', async () => {
    const id = await upsertApplication(makeApp());
    expect(id).toBeGreaterThan(0);

    const apps = await getAllApplications();
    expect(apps.length).toBe(1);
    expect(apps[0].status).toBe('pending');
  });

  it('updates existing application by job_id', async () => {
    await upsertApplication(makeApp({ job_id: 100 }));
    await upsertApplication(makeApp({ job_id: 100, status: 'applied' }));

    const app = await getApplicationByJobId(100);
    expect(app!.status).toBe('applied');
  });

  it('returns all applications', async () => {
    await upsertApplication(makeApp({ job_id: 1 }));
    await upsertApplication(makeApp({ job_id: 2 }));
    await upsertApplication(makeApp({ job_id: 3 }));

    const apps = await getAllApplications();
    expect(apps.length).toBe(3);
  });
});
