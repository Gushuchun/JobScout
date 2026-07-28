import { describe, it, expect, beforeEach } from 'vitest';
import { getDB } from '../db/index';
import {
  savePreference,
  getPreference,
  getAllPreferences,
  deletePreference,
} from '../db/preferences';
import type { Preference } from '../../shared/types';

const makePref = (overrides?: Partial<Preference>): Preference => ({
  name: '深圳后端',
  target_cities: ['深圳', '北京'],
  target_job_titles: ['Go开发', '后端工程师'],
  preferred_industries: ['互联网'],
  benefits_required: ['五险一金'],
  min_salary: 20000,
  work_schedule: 'double',
  exclude_outsourcing: true,
  outsourcing_whitelist: [],
  accept_remote: false,
  practice_count: 8,
  value_count: 15,
  is_active: true,
  created_at: Date.now(),
  updated_at: Date.now(),
  ...overrides,
});

describe('PreferenceDB', () => {
  beforeEach(async () => {
    const db = await getDB();
    await db.clear('preferences');
  });

  it('saves and retrieves a preference', async () => {
    const id = await savePreference(makePref());
    const pref = await getPreference(id);
    expect(pref).toBeDefined();
    expect(pref!.name).toBe('深圳后端');
    expect(pref!.target_cities).toEqual(['深圳', '北京']);
    expect(pref!.practice_count).toBe(8);
  });

  it('lists all preferences', async () => {
    await savePreference(makePref({ name: 'A' }));
    await savePreference(makePref({ name: 'B' }));
    const all = await getAllPreferences();
    expect(all.length).toBe(2);
  });

  it('deletes a preference', async () => {
    const id = await savePreference(makePref());
    await deletePreference(id);
    expect(await getPreference(id)).toBeUndefined();
  });
});
