// ============================================================
// IndexedDB — Resume CRUD
// ============================================================

import { getDB } from './index';
import type { Resume } from '../../shared/types';

/**
 * Inserts or updates a resume record in IndexedDB.
 * Sets `updated_at` to the current timestamp and `created_at` if not already set.
 *
 * @param resume - The resume object to save
 * @returns The primary key of the stored record
 */
export async function saveResume(resume: Resume): Promise<number> {
  const db = await getDB();
  resume.updated_at = Date.now();
  if (!resume.created_at) resume.created_at = Date.now();
  return db.put('resumes', resume) as Promise<number>;
}

/**
 * Retrieves a single resume by its primary key.
 *
 * @param id - The primary key of the resume to fetch
 * @returns The resume object if found, or `undefined` if no record matches the id
 */
export async function getResume(id: number): Promise<Resume | undefined> {
  const db = await getDB();
  return db.get('resumes', id);
}

/**
 * Retrieves all resume records sorted by their `created_at` index.
 *
 * @returns An array of all resume objects in creation-date order
 */
export async function getAllResumes(): Promise<Resume[]> {
  const db = await getDB();
  return db.getAllFromIndex('resumes', 'created_at');
}

/**
 * Deletes a resume record from IndexedDB by its primary key.
 *
 * @param id - The primary key of the resume to delete
 * @returns A promise that resolves when the deletion completes
 */
export async function deleteResume(id: number): Promise<void> {
  const db = await getDB();
  await db.delete('resumes', id);
}

/**
 * Updates the analysis text for an existing resume record.
 * Also refreshes `updated_at` to the current timestamp.
 * If no record matches the given id this is a no-op.
 *
 * @param id - The primary key of the resume to update
 * @param analysisText - The analysis content to store on the record
 * @returns A promise that resolves when the update completes
 */
export async function updateResumeAnalysis(id: number, analysisText: string): Promise<void> {
  const db = await getDB();
  const resume = await db.get('resumes', id);
  if (resume) {
    resume.analysis_text = analysisText;
    resume.updated_at = Date.now();
    await db.put('resumes', resume);
  }
}
