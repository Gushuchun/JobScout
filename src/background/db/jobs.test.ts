import { describe, it, expect, beforeEach } from 'vitest';
import { getDB } from './index';
import { saveJob, saveJobs, getJob, getJobByPlatformId, getJobsByTier, getMatches } from './jobs';
import type { Job } from '../../shared/types';

const makeJob = (overrides?: Partial<Job>): Job => ({
  resume_id: 1,
  preference_id: 1,
  platform: 'boss',
  job_id_on_platform: 'job_001',
  job_title: 'Go Developer',
  company_name: 'Tech Corp',
  city: '深圳',
  salary_min: 20000,
  salary_max: 40000,
  job_description: 'Write Go code',
  job_url: '/job_detail/123.html',
  benefits: ['五险一金'],
  tags: ['Go', 'K8s'],
  tier: 'value',
  match_score: 85,
  skill_match: 25,
  experience_match: 20,
  responsibility_match: 18,
  education_match: 4,
  city_commute: 8,
  salary_match: 10,
  match_highlights: ['Great fit'],
  match_concerns: ['None'],
  analysis_summary: 'Good match',
  created_at: Date.now(),
  ...overrides,
});

describe('JobDB', () => {
  beforeEach(async () => {
    const db = await getDB();
    await db.clear('jobs');
  });

  it('saves and retrieves a job', async () => {
    const id = await saveJob(makeJob());
    expect(id).toBeGreaterThan(0);

    const job = await getJob(id);
    expect(job).toBeDefined();
    expect(job!.job_title).toBe('Go Developer');
    expect(job!.match_score).toBe(85);
  });

  it('deduplicates by job_id_on_platform on save', async () => {
    await saveJob(makeJob({ job_id_on_platform: 'dup_001', job_title: 'First' }));
    await saveJob(makeJob({ job_id_on_platform: 'dup_001', job_title: 'Updated' }));

    const job = await getJobByPlatformId('dup_001');
    expect(job!.job_title).toBe('Updated');
  });

  it('batch saves jobs', async () => {
    const jobs = [
      makeJob({ job_id_on_platform: 'b1', job_title: 'Job 1' }),
      makeJob({ job_id_on_platform: 'b2', job_title: 'Job 2' }),
      makeJob({ job_id_on_platform: 'b3', job_title: 'Job 3' }),
    ];
    await saveJobs(jobs);

    const all = await getMatches({ limit: 50 });
    expect(all.total).toBe(3);
  });

  it('filters by tier', async () => {
    await saveJob(makeJob({ job_id_on_platform: 'v1', tier: 'value', match_score: 90 }));
    await saveJob(makeJob({ job_id_on_platform: 'p1', tier: 'practice', match_score: 50 }));

    const valueJobs = await getJobsByTier('value');
    expect(valueJobs.length).toBe(1);
    expect(valueJobs[0].tier).toBe('value');

    const practiceJobs = await getJobsByTier('practice');
    expect(practiceJobs.length).toBe(1);
  });

  it('sorts by match_score desc', async () => {
    await saveJob(makeJob({ job_id_on_platform: 's1', match_score: 60 }));
    await saveJob(makeJob({ job_id_on_platform: 's2', match_score: 90 }));
    await saveJob(makeJob({ job_id_on_platform: 's3', match_score: 75 }));

    const { jobs } = await getMatches({});
    expect(jobs[0].match_score).toBe(90);
    expect(jobs[1].match_score).toBe(75);
    expect(jobs[2].match_score).toBe(60);
  });

  it('paginates results', async () => {
    for (let i = 0; i < 10; i++) {
      await saveJob(makeJob({ job_id_on_platform: `p_${i}`, match_score: 100 - i }));
    }
    const { jobs, total } = await getMatches({ limit: 3, offset: 0 });
    expect(jobs.length).toBe(3);
    expect(total).toBe(10);
  });
});
