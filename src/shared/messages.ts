// ============================================================
// AI Job Matcher — Message Types (Inter-component communication)
// ============================================================

import type {
  ExtractedJob,
  Preference,
  LLMConfig,
  MatchResult,
  AnalysisChunk,
  Stats,
  Job,
  Resume,
  Application,
} from './types';

// ---- Content Script → Background Worker ----

export type ContentMessage =
  | { type: 'EXTRACT_JOBS'; jobs: ExtractedJob[] }
  | { type: 'ANALYZE_PAGE'; resumeId: number; preferenceId: number }
  | { type: 'ANALYZE_SINGLE'; job: ExtractedJob; resumeId: number }
  | { type: 'GET_JOB_MATCH'; jobIdOnPlatform: string }
  | { type: 'MARK_APPLIED'; jobId: number }
  | { type: 'DETECT_CHAT_STATUS'; status: string; chatId: string };

// ---- Background Worker → Content Script ----

export type BackgroundMessage =
  | { type: 'MATCH_RESULTS'; results: MatchResult[]; jobIds: string[] }
  | { type: 'SINGLE_MATCH_RESULT'; result: MatchResult; jobIdOnPlatform: string }
  | { type: 'CACHED_MATCH'; result: MatchResult; jobIdOnPlatform: string }
  | { type: 'MATCH_ERROR'; error: string; jobIdOnPlatform?: string };

// ---- Popup / Side Panel → Background Worker ----

export type UIMessage =
  | {
      type: 'UPLOAD_RESUME';
      name: string;
      fileData: ArrayBuffer;
      fileName: string;
      fileType: string;
    }
  | { type: 'GET_RESUMES' }
  | { type: 'GET_RESUME'; id: number }
  | { type: 'DELETE_RESUME'; id: number }
  | { type: 'START_ANALYSIS'; resumeId: number }
  | { type: 'SAVE_PREFERENCE'; pref: Preference }
  | { type: 'GET_PREFERENCES' }
  | { type: 'DELETE_PREFERENCE'; id: number }
  | {
      type: 'GET_MATCHES';
      filters?: { tier?: string; resumeId?: number; page?: number; pageSize?: number };
    }
  | { type: 'GET_MATCH'; id: number }
  | { type: 'SAVE_LLM_CONFIG'; config: LLMConfig }
  | { type: 'GET_LLM_CONFIG' }
  | { type: 'TEST_LLM'; config: LLMConfig }
  | { type: 'GET_APPLICATIONS' }
  | { type: 'UPDATE_TRACKER'; appId: number; status: string }
  | { type: 'MARK_JOB_APPLIED'; jobId: number }
  | { type: 'GET_STATS' };

// ---- Background Worker → Popup / Side Panel ----

export type BackgroundUIResponse =
  | { type: 'RESUMES_LIST'; resumes: Resume[] }
  | { type: 'RESUME_DETAIL'; resume: Resume }
  | { type: 'RESUME_DELETED'; id: number }
  | { type: 'ANALYSIS_STREAM'; chunk: AnalysisChunk }
  | { type: 'ANALYSIS_COMPLETE'; resumeId: number; analysisText: string }
  | { type: 'PREFERENCES_LIST'; preferences: Preference[] }
  | { type: 'PREFERENCE_SAVED'; pref: Preference }
  | { type: 'PREFERENCE_DELETED'; id: number }
  | { type: 'MATCHES_LIST'; matches: Job[]; total: number }
  | { type: 'MATCH_DETAIL'; match: Job }
  | { type: 'LLM_CONFIG'; config: LLMConfig | null }
  | { type: 'LLM_CONFIG_SAVED'; ok: boolean }
  | { type: 'LLM_TEST_RESULT'; ok: boolean; error?: string }
  | { type: 'APPLICATIONS_LIST'; applications: Application[] }
  | { type: 'TRACKER_UPDATED'; application: Application }
  | { type: 'STATS'; stats: Stats }
  | { type: 'ERROR'; detail: string };
