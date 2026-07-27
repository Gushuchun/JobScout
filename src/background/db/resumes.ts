// ============================================================
// IndexedDB — Resume CRUD
// ============================================================

import { getDB } from './index';
import type { Resume } from '../../shared/types';

export async function saveResume(resume: Resume): Promise<number> {
  const db = await getDB();
  resume.updated_at = Date.now();
  if (!resume.created_at) resume.created_at = Date.now();
  return db.put('resumes', resume);
}

export async function getResume(id: number): Promise<Resume | undefined> {
  const db = await getDB();
  return db.get('resumes', id);
}

export async function getAllResumes(): Promise<Resume[]> {
  const db = await getDB();
  return db.getAllFromIndex('resumes', 'created_at');
}

export async function deleteResume(id: number): Promise<void> {
  const db = await getDB();
  await db.delete('resumes', id);
}

export async function updateResumeAnalysis(id: number, analysisText: string): Promise<void> {
  const db = await getDB();
  const resume = await db.get('resumes', id);
  if (resume) {
    resume.analysis_text = analysisText;
    resume.updated_at = Date.now();
    await db.put('resumes', resume);
  }
}
