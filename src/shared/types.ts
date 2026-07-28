// ============================================================
// AI Job Matcher — Global Type Definitions
// ============================================================

// ---- LLM / Agent Types ----

export interface LLMConfig {
  provider: string; // user-defined provider name, e.g. "deepseek", "openai", or custom
  apiKey: string;
  baseUrl: string; // OpenAI-compatible endpoint
  model: string; // model name to pass in API request
  temperature: number;
  isActive: boolean;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_call_id?: string;
  tool_calls?: ToolCall[];
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string; // JSON string
  };
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>; // JSON Schema
  execute: (args: Record<string, unknown>) => Promise<string>;
}

// ---- Agent Result Types ----

export interface MatchResult {
  skill_match: number;
  experience_match: number;
  responsibility_match: number;
  education_match: number;
  city_commute: number;
  salary_match: number;
  match_score: number;
  tier: 'value' | 'practice' | 'excluded';
  match_highlights: string[];
  match_concerns: string[];
  analysis_summary: string;
}

export interface FilterResult {
  results: boolean[];
}

// ---- Data Models (IndexedDB) ----

export interface Resume {
  id?: number;
  name: string;
  original_filename: string;
  file_type: 'pdf' | 'docx' | 'txt';
  file_data: Blob;
  raw_text: string;
  analysis_text: string;
  created_at: number;
  updated_at: number;
}

export interface Preference {
  id?: number;
  name: string;
  target_cities: string[];
  target_job_titles: string[];
  preferred_industries: string[];
  benefits_required: string[];
  min_salary: number;
  expected_salary_min?: number;
  expected_salary_max?: number;
  work_schedule: 'double' | 'single';
  exclude_outsourcing: boolean;
  outsourcing_whitelist: string[];
  accept_remote: boolean;
  practice_count: number;
  value_count: number;
  is_active: boolean;
  created_at: number;
  updated_at: number;
}

export interface Job {
  id?: number;
  resume_id: number;
  preference_id: number;
  platform: string;
  job_id_on_platform: string;
  job_title: string;
  company_name: string;
  company_size?: string;
  company_industry?: string;
  salary_min?: number;
  salary_max?: number;
  salary_months?: number;
  city?: string;
  experience_required?: string;
  education_required?: string;
  job_description?: string;
  job_url?: string;
  benefits: string[];
  tags: string[];
  hr_name?: string;
  hr_title?: string;
  post_date?: string;
  // match result
  tier: 'value' | 'practice' | 'excluded';
  match_score: number;
  skill_match: number;
  experience_match: number;
  responsibility_match: number;
  education_match: number;
  city_commute: number;
  salary_match: number;
  match_highlights: string[];
  match_concerns: string[];
  analysis_summary: string;
  created_at: number;
}

export interface Application {
  id?: number;
  job_id: number;
  status: 'pending' | 'applied' | 'hr_viewed' | 'interviewed' | 'offered' | 'rejected';
  applied_at?: number;
  hr_viewed_at?: number;
  interviewed_at?: number;
  offered_at?: number;
  rejected_at?: number;
  notes?: string;
  created_at: number;
  updated_at: number;
}

// ---- Content Script: Extracted Job from BOSS DOM ----

export interface ExtractedJob {
  platform: string;
  job_id_on_platform: string;
  job_title: string;
  company_name: string;
  company_size?: string;
  company_industry?: string;
  salary_min?: number;
  salary_max?: number;
  salary_months?: number;
  city?: string;
  district?: string;
  experience_required?: string;
  education_required?: string;
  job_description?: string;
  job_url?: string;
  benefits: string[];
  tags: string[];
  hr_name?: string;
  hr_title?: string;
  hr_last_active?: string;
  post_date?: string;
}

// ---- Streaming Chunk Types ----

export interface AnalysisChunk {
  type: 'token' | 'reasoning' | 'tool' | 'done' | 'error';
  content?: string;
  toolName?: string;
  toolInput?: Record<string, unknown>;
  result?: { content: string } | MatchResult | FilterResult;
  error?: string;
}

// ---- Stats ----

export interface Stats {
  totalJobs: number;
  totalMatches: number;
  valueCount: number;
  practiceCount: number;
  appliedCount: number;
  hrViewed: number;
  offers: number;
}
