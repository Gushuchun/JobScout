import { describe, it, expect, beforeEach } from 'vitest';
import { getDB } from './index';
import {
  saveResume,
  getResume,
  getAllResumes,
  deleteResume,
  updateResumeAnalysis,
} from './resumes';
import type { Resume } from '../../shared/types';

const makeResume = (overrides?: Partial<Resume>): Resume => ({
  name: 'Test Resume',
  original_filename: 'test.pdf',
  file_type: 'pdf',
  file_data: new Blob(['test data']),
  raw_text: 'Hello world',
  analysis_text: '',
  created_at: Date.now(),
  updated_at: Date.now(),
  ...overrides,
});

describe('ResumeDB', () => {
  beforeEach(async () => {
    const db = await getDB();
    await db.clear('resumes');
  });

  it('saves and retrieves a resume', async () => {
    const id = await saveResume(makeResume());
    expect(id).toBeGreaterThan(0);

    const r = await getResume(id);
    expect(r).toBeDefined();
    expect(r!.name).toBe('Test Resume');
    expect(r!.raw_text).toBe('Hello world');
  });

  it('lists all resumes', async () => {
    await saveResume(makeResume({ name: 'A' }));
    await saveResume(makeResume({ name: 'B' }));

    const all = await getAllResumes();
    expect(all.length).toBe(2);
  });

  it('deletes a resume', async () => {
    const id = await saveResume(makeResume());
    await deleteResume(id);

    const r = await getResume(id);
    expect(r).toBeUndefined();
  });

  it('updates analysis text', async () => {
    const id = await saveResume(makeResume());
    await updateResumeAnalysis(id, '# Analysis Report\nGreat candidate');

    const r = await getResume(id);
    expect(r!.analysis_text).toBe('# Analysis Report\nGreat candidate');
  });

  it('auto-sets created_at and updated_at', async () => {
    const id = await saveResume(makeResume({ created_at: 0 }));
    const r = await getResume(id);
    expect(r!.created_at).toBeGreaterThan(0);
    expect(r!.updated_at).toBeGreaterThan(0);
  });
});
