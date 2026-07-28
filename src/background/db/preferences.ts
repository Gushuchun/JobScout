// ============================================================
// IndexedDB — Preference CRUD
// ============================================================

import { getDB } from './index';
import type { Preference } from '../../shared/types';

/**
 * Save (insert or update) a preference record in IndexedDB.
 * Timestamps `updated_at` (and `created_at` if absent) are set automatically.
 *
 * @param pref - The preference object to persist.
 * @returns A promise resolving to the numeric key assigned by IndexedDB.
 */
export async function savePreference(pref: Preference): Promise<number> {
  const db = await getDB();
  pref.updated_at = Date.now();
  if (!pref.created_at) pref.created_at = Date.now();
  return db.put('preferences', pref) as Promise<number>;
}

/**
 * Retrieve a single preference record by its numeric id.
 *
 * @param id - The numeric key of the preference to retrieve.
 * @returns A promise resolving to the preference object, or `undefined` if not found.
 */
export async function getPreference(id: number): Promise<Preference | undefined> {
  const db = await getDB();
  return db.get('preferences', id);
}

/**
 * Retrieve all preference records, ordered by `created_at` ascending.
 *
 * @returns A promise resolving to an array of all preference objects.
 */
export async function getAllPreferences(): Promise<Preference[]> {
  const db = await getDB();
  return db.getAllFromIndex('preferences', 'created_at');
}

/**
 * Delete a preference record by its numeric id.
 *
 * @param id - The numeric key of the preference to delete.
 * @returns A promise that resolves once the deletion is complete.
 */
export async function deletePreference(id: number): Promise<void> {
  const db = await getDB();
  await db.delete('preferences', id);
}

/**
 * Retrieve all preferences whose `is_active` field is `true`.
 * Fetches via the `is_active` index and then filters client-side to guarantee
 * only truly-active records are included.
 *
 * @returns A promise resolving to an array of active preference objects.
 */
export async function getActivePreferences(): Promise<Preference[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('preferences', 'is_active');
  return all.filter((p) => p.is_active);
}
