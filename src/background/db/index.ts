// ============================================================
// IndexedDB — Database initialization & helpers
// ============================================================

import { openDB, type IDBPDatabase } from 'idb';
import { DB_NAME, DB_VERSION } from '../../shared/constants';
import type { Resume, Preference, Job, Application } from '../../shared/types';

let dbPromise: Promise<IDBPDatabase> | null = null;

export function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Resumes store
        if (!db.objectStoreNames.contains('resumes')) {
          const resumes = db.createObjectStore('resumes', { keyPath: 'id', autoIncrement: true });
          resumes.createIndex('created_at', 'created_at');
        }

        // Preferences store
        if (!db.objectStoreNames.contains('preferences')) {
          const prefs = db.createObjectStore('preferences', { keyPath: 'id', autoIncrement: true });
          prefs.createIndex('is_active', 'is_active');
          prefs.createIndex('created_at', 'created_at');
        }

        // Jobs store
        if (!db.objectStoreNames.contains('jobs')) {
          const jobs = db.createObjectStore('jobs', { keyPath: 'id', autoIncrement: true });
          jobs.createIndex('job_id_on_platform', 'job_id_on_platform', { unique: true });
          jobs.createIndex('tier', 'tier');
          jobs.createIndex('match_score', 'match_score');
          jobs.createIndex('resume_id', 'resume_id');
          jobs.createIndex('created_at', 'created_at');
        }

        // Applications store
        if (!db.objectStoreNames.contains('applications')) {
          const apps = db.createObjectStore('applications', { keyPath: 'id', autoIncrement: true });
          apps.createIndex('job_id', 'job_id', { unique: true });
          apps.createIndex('status', 'status');
          apps.createIndex('updated_at', 'updated_at');
        }
      },
    });
  }
  return dbPromise;
}
