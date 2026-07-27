// ============================================================
// IndexedDB — Preference CRUD
// ============================================================

import { getDB } from './index';
import type { Preference } from '../../shared/types';

export async function savePreference(pref: Preference): Promise<number> {
  const db = await getDB();
  pref.updated_at = Date.now();
  if (!pref.created_at) pref.created_at = Date.now();
  return db.put('preferences', pref);
}

export async function getPreference(id: number): Promise<Preference | undefined> {
  const db = await getDB();
  return db.get('preferences', id);
}

export async function getAllPreferences(): Promise<Preference[]> {
  const db = await getDB();
  return db.getAllFromIndex('preferences', 'created_at');
}

export async function deletePreference(id: number): Promise<void> {
  const db = await getDB();
  await db.delete('preferences', id);
}

export async function getActivePreferences(): Promise<Preference[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('preferences', 'is_active', true);
  return all;
}
