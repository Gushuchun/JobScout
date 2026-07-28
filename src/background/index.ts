// ============================================================
// Background Service Worker — Message Router + Orchestrator
// ============================================================

import type {
  ContentMessage,
  UIMessage,
  BackgroundMessage,
  BackgroundUIResponse,
} from '../shared/messages';
import type {
  LLMConfig,
  ExtractedJob,
  Job,
  MatchResult,
  Preference,
  AnalysisChunk,
} from '../shared/types';
import { fillTemplate } from '../shared/utils';

// DB
import * as ResumeDB from './db/resumes';
import * as PrefDB from './db/preferences';
import * as JobDB from './db/jobs';
import * as TrackerDB from './db/tracker';

// Agent Engine
import { runAgent, runAgentStream, type AgentConfig } from './agent-engine/engine';
import { resumeAnalyzerConfig } from './agents/resume-analyzer';
import { jobMatcherConfig } from './agents/job-matcher';
import { coarseFilterConfig } from './agents/coarse-filter';

// ---- Init ----

// ---- LLM Config Helpers ----

async function getLLMConfig(): Promise<LLMConfig | null> {
  const result = await chrome.storage.local.get('llm_config');
  return result.llm_config || null;
}

// ---- Message Router ----

chrome.runtime.onMessage.addListener(
  (message: ContentMessage | UIMessage, sender, sendResponse) => {
    // Route by message type
    handleMessage(message, sender)
      .then(sendResponse)
      .catch((err) => {
        sendResponse({ type: 'ERROR', detail: err.message } as BackgroundUIResponse);
      });
    return true; // keep channel open for async response
  },
);

// ---- Long-lived connections (SSE streaming) ----

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'analysis-stream') {
    port.onMessage.addListener(async (msg: UIMessage) => {
      if (msg.type === 'START_ANALYSIS') {
        await handleStreamAnalysis(port, msg.resumeId);
      }
    });
  }
});

// ---- Side Panel ----

chrome.sidePanel?.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {});

// ============================================================
// Message Handlers
// ============================================================

async function handleMessage(
  msg: ContentMessage | UIMessage,
  _sender: chrome.runtime.MessageSender,
): Promise<BackgroundMessage | BackgroundUIResponse | void> {
  switch (msg.type) {
    // ---- Content Script → Background ----
    case 'ANALYZE_PAGE':
      return handleAnalyzePage(msg.resumeId, msg.preferenceId);
    case 'ANALYZE_SINGLE':
      return handleAnalyzeSingle(msg.job, msg.resumeId);
    case 'GET_JOB_MATCH':
      return handleGetJobMatch(msg.jobIdOnPlatform);

    // ---- Popup UI → Background ----
    case 'UPLOAD_RESUME':
      return handleUploadResume(msg.name, msg.fileData, msg.fileName, msg.fileType as any);
    case 'GET_RESUMES':
      return handleGetResumes();
    case 'GET_RESUME':
      return handleGetResume(msg.id);
    case 'DELETE_RESUME':
      return handleDeleteResume(msg.id);
    case 'SAVE_PREFERENCE':
      return handleSavePreference(msg.pref);
    case 'GET_PREFERENCES':
      return handleGetPreferences();
    case 'DELETE_PREFERENCE':
      return handleDeletePreference(msg.id);
    case 'GET_MATCHES':
      return handleGetMatches(msg.filters);
    case 'GET_MATCH':
      return handleGetMatch(msg.id);
    case 'SAVE_LLM_CONFIG':
      return handleSaveLLMConfig(msg.config);
    case 'GET_LLM_CONFIG':
      return handleGetLLMConfig();
    case 'TEST_LLM':
      return handleTestLLM(msg.config);
    case 'GET_APPLICATIONS':
      return handleGetApplications();
    case 'UPDATE_TRACKER':
      return handleUpdateTracker(msg.appId, msg.status);
    case 'MARK_JOB_APPLIED':
      return handleMarkJobApplied(msg.jobId);
    case 'GET_STATS':
      return handleGetStats();

    default:
      return { type: 'ERROR', detail: `Unknown message type: ${(msg as any).type}` };
  }
}

// ============================================================
// Content Script Handlers
// ============================================================

async function handleAnalyzePage(resumeId: number, prefId: number): Promise<BackgroundMessage> {
  try {
    // Get current tab to extract jobs
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return { type: 'MATCH_ERROR', error: 'No active tab' };

    // Send message to content script to extract jobs
    const response = await chrome.tabs.sendMessage(tab.id, { type: 'EXTRACT_JOBS' });

    const extractedJobs: ExtractedJob[] = response?.jobs || [];
    if (extractedJobs.length === 0) {
      return { type: 'MATCH_ERROR', error: 'No jobs found on this page' };
    }

    const llmConfig = await getLLMConfig();
    const preference = await PrefDB.getPreference(prefId);

    // Step 1: Coarse filter
    const resume = await ResumeDB.getResume(resumeId);
    if (!resume) return { type: 'MATCH_ERROR', error: 'Resume not found' };

    // Build job list for filter
    const jobListStr = extractedJobs
      .map(
        (j, i) =>
          `[${i}] ${j.job_title} @ ${j.company_name}\n    ${(j.job_description || '').slice(0, 200)}\n    ${j.experience_required || ''}`,
      )
      .join('\n');

    const filterResult = await runAgent(
      coarseFilterConfig,
      {
        resume_text: resume.raw_text || resume.analysis_text,
        job_count: extractedJobs.length,
        job_list: jobListStr,
      },
      llmConfig!,
    );

    // Parse filter results
    let keepFlags: boolean[] = [];
    try {
      const parsed = JSON.parse(filterResult);
      keepFlags = parsed.results || parsed;
    } catch {
      keepFlags = new Array(extractedJobs.length).fill(true);
    }

    // Step 2: Match filtered jobs
    const filtered = extractedJobs.filter((_, i) => keepFlags[i]);
    const results: MatchResult[] = [];
    const matchedJobs: Job[] = [];

    for (const job of filtered) {
      try {
        const matchJson = await runAgent(
          jobMatcherConfig,
          {
            analysis_text: resume.analysis_text || resume.raw_text,
            job_title: job.job_title,
            company_name: job.company_name,
            city: job.city || '',
            salary_min: (job.salary_min || 0) / 1000,
            salary_max: (job.salary_max || 0) / 1000,
            experience_required: job.experience_required || '',
            job_description: job.job_description || '',
          },
          llmConfig!,
        );

        const match: MatchResult = JSON.parse(matchJson);
        if (!match.match_score) {
          match.match_score =
            match.skill_match +
            match.experience_match +
            match.responsibility_match +
            match.education_match +
            match.city_commute +
            match.salary_match;
        }

        results.push(match);

        // Save to DB
        const fullJob: Job = {
          resume_id: resumeId,
          preference_id: prefId,
          platform: job.platform,
          job_id_on_platform: job.job_id_on_platform,
          job_title: job.job_title,
          company_name: job.company_name,
          company_size: job.company_size,
          company_industry: job.company_industry,
          salary_min: job.salary_min,
          salary_max: job.salary_max,
          salary_months: job.salary_months,
          city: job.city,
          experience_required: job.experience_required,
          education_required: job.education_required,
          job_description: job.job_description,
          job_url: job.job_url,
          benefits: job.benefits,
          tags: job.tags,
          hr_name: job.hr_name,
          hr_title: job.hr_title,
          post_date: job.post_date,
          tier: match.tier,
          match_score: match.match_score,
          skill_match: match.skill_match,
          experience_match: match.experience_match,
          responsibility_match: match.responsibility_match,
          education_match: match.education_match,
          city_commute: match.city_commute,
          salary_match: match.salary_match,
          match_highlights: match.match_highlights,
          match_concerns: match.match_concerns,
          analysis_summary: match.analysis_summary,
          created_at: Date.now(),
        };
        matchedJobs.push(fullJob);
      } catch (err: any) {
        console.error(`Match failed for ${job.job_title}:`, err);
      }
    }

    // Batch save to DB
    await JobDB.saveJobs(matchedJobs);

    return {
      type: 'MATCH_RESULTS',
      results,
      jobIds: matchedJobs.map((j) => j.job_id_on_platform),
    };
  } catch (err: any) {
    return { type: 'MATCH_ERROR', error: err.message };
  }
}

async function handleAnalyzeSingle(
  job: ExtractedJob,
  resumeId: number,
): Promise<BackgroundMessage> {
  try {
    const llmConfig = await getLLMConfig();
    if (!llmConfig) return { type: 'MATCH_ERROR', error: 'No LLM configured' };

    const resume = await ResumeDB.getResume(resumeId);
    if (!resume) return { type: 'MATCH_ERROR', error: 'Resume not found' };

    const matchJson = await runAgent(
      jobMatcherConfig,
      {
        analysis_text: resume.analysis_text || resume.raw_text,
        job_title: job.job_title,
        company_name: job.company_name,
        city: job.city || '',
        salary_min: (job.salary_min || 0) / 1000,
        salary_max: (job.salary_max || 0) / 1000,
        experience_required: job.experience_required || '',
        job_description: job.job_description || '',
      },
      llmConfig,
    );

    const match: MatchResult = JSON.parse(matchJson);
    if (!match.match_score) {
      match.match_score =
        match.skill_match +
        match.experience_match +
        match.responsibility_match +
        match.education_match +
        match.city_commute +
        match.salary_match;
    }

    return { type: 'SINGLE_MATCH_RESULT', result: match, jobIdOnPlatform: job.job_id_on_platform };
  } catch (err: any) {
    return { type: 'MATCH_ERROR', error: err.message };
  }
}

async function handleGetJobMatch(jobIdOnPlatform: string): Promise<BackgroundMessage> {
  const job = await JobDB.getJobByPlatformId(jobIdOnPlatform);
  if (job) {
    const result: MatchResult = {
      skill_match: job.skill_match,
      experience_match: job.experience_match,
      responsibility_match: job.responsibility_match,
      education_match: job.education_match,
      city_commute: job.city_commute,
      salary_match: job.salary_match,
      match_score: job.match_score,
      tier: job.tier,
      match_highlights: job.match_highlights,
      match_concerns: job.match_concerns,
      analysis_summary: job.analysis_summary,
    };
    return { type: 'CACHED_MATCH', result, jobIdOnPlatform };
  }
  return { type: 'MATCH_ERROR', error: 'Not analyzed yet', jobIdOnPlatform };
}

// ============================================================
// Popup UI Handlers
// ============================================================

async function handleUploadResume(
  name: string,
  fileData: ArrayBuffer,
  fileName: string,
  fileType: string,
): Promise<BackgroundUIResponse> {
  try {
    let rawText = '';

    // Extract text from file
    if (fileType === 'pdf') {
      rawText = await extractPDFText(fileData);
    } else if (fileType === 'docx') {
      rawText = await extractDocxText(fileData);
    } else {
      rawText = new TextDecoder().decode(fileData);
    }

    const id = await ResumeDB.saveResume({
      name,
      original_filename: fileName,
      file_type: fileType as any,
      file_data: new Blob([fileData]),
      raw_text: rawText,
      analysis_text: '',
      created_at: Date.now(),
      updated_at: Date.now(),
    });

    return {
      type: 'RESUME_DETAIL',
      resume: {
        id,
        name,
        original_filename: fileName,
        file_type: fileType as any,
        file_data: new Blob([fileData]),
        raw_text: rawText,
        analysis_text: '',
        created_at: Date.now(),
        updated_at: Date.now(),
      },
    };
  } catch (err: any) {
    return { type: 'ERROR', detail: err.message };
  }
}

async function handleStreamAnalysis(port: chrome.runtime.Port, resumeId: number): Promise<void> {
  try {
    const llmConfig = await getLLMConfig();
    if (!llmConfig) {
      port.postMessage({
        type: 'ERROR',
        detail: 'No LLM configured. Please configure in Settings.',
      });
      return;
    }

    const resume = await ResumeDB.getResume(resumeId);
    if (!resume) {
      port.postMessage({ type: 'ERROR', detail: 'Resume not found' });
      return;
    }

    let fullContent = '';

    for await (const event of runAgentStream(
      resumeAnalyzerConfig,
      { resume_text: resume.raw_text },
      llmConfig,
    )) {
      if (event.type === 'token') {
        fullContent += event.content || '';
        port.postMessage({
          type: 'ANALYSIS_STREAM',
          chunk: { type: 'token', content: event.content },
        } as BackgroundUIResponse);
      } else if (event.type === 'reasoning') {
        port.postMessage({
          type: 'ANALYSIS_STREAM',
          chunk: { type: 'reasoning', content: event.content },
        } as BackgroundUIResponse);
      } else if (event.type === 'tool_call') {
        port.postMessage({
          type: 'ANALYSIS_STREAM',
          chunk: { type: 'tool', toolName: event.toolCall?.name },
        } as BackgroundUIResponse);
      } else if (event.type === 'error') {
        port.postMessage({ type: 'ERROR', detail: event.error || 'Unknown error' });
        return;
      } else if (event.type === 'done') {
        await ResumeDB.updateResumeAnalysis(resumeId, fullContent);
        port.postMessage({
          type: 'ANALYSIS_COMPLETE',
          resumeId,
          analysisText: fullContent,
        } as BackgroundUIResponse);
        return;
      }
    }
  } catch (err: any) {
    port.postMessage({ type: 'ERROR', detail: err.message });
  }
}

async function handleGetResumes(): Promise<BackgroundUIResponse> {
  const resumes = await ResumeDB.getAllResumes();
  return { type: 'RESUMES_LIST', resumes: resumes.reverse() };
}

async function handleGetResume(id: number): Promise<BackgroundUIResponse> {
  const resume = await ResumeDB.getResume(id);
  if (!resume) return { type: 'ERROR', detail: 'Resume not found' };
  return { type: 'RESUME_DETAIL', resume };
}

async function handleDeleteResume(id: number): Promise<BackgroundUIResponse> {
  await ResumeDB.deleteResume(id);
  return { type: 'RESUME_DELETED', id };
}

async function handleSavePreference(pref: Preference): Promise<BackgroundUIResponse> {
  const id = await PrefDB.savePreference(pref);
  return { type: 'PREFERENCE_SAVED', pref: { ...pref, id } };
}

async function handleGetPreferences(): Promise<BackgroundUIResponse> {
  const preferences = await PrefDB.getAllPreferences();
  return { type: 'PREFERENCES_LIST', preferences: preferences.reverse() };
}

async function handleDeletePreference(id: number): Promise<BackgroundUIResponse> {
  await PrefDB.deletePreference(id);
  return { type: 'PREFERENCE_DELETED', id };
}

async function handleGetMatches(filters?: any): Promise<BackgroundUIResponse> {
  const { jobs, total } = await JobDB.getMatches(filters);
  return { type: 'MATCHES_LIST', matches: jobs, total };
}

async function handleGetMatch(id: number): Promise<BackgroundUIResponse> {
  const job = await JobDB.getJob(id);
  if (!job) return { type: 'ERROR', detail: 'Match not found' };
  return { type: 'MATCH_DETAIL', match: job };
}

async function handleSaveLLMConfig(config: LLMConfig): Promise<BackgroundUIResponse> {
  await chrome.storage.local.set({
    llm_config: config,
  });
  return { type: 'LLM_CONFIG_SAVED', ok: true };
}

async function handleGetLLMConfig(): Promise<BackgroundUIResponse> {
  const config = await getLLMConfig();
  return { type: 'LLM_CONFIG', config };
}

async function handleTestLLM(config: LLMConfig): Promise<BackgroundUIResponse> {
  try {
    const resp = await fetch(config.baseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.model,
        messages: [{ role: 'user', content: 'Hi' }],
        max_tokens: 5,
      }),
    });
    if (!resp.ok) {
      const err = await resp.text();
      return { type: 'LLM_TEST_RESULT', ok: false, error: `${resp.status}: ${err}` };
    }
    return { type: 'LLM_TEST_RESULT', ok: true };
  } catch (err: any) {
    return { type: 'LLM_TEST_RESULT', ok: false, error: err.message };
  }
}

async function handleGetApplications(): Promise<BackgroundUIResponse> {
  const apps = await TrackerDB.getAllApplications();
  return { type: 'APPLICATIONS_LIST', applications: apps };
}

async function handleUpdateTracker(appId: number, status: string): Promise<BackgroundUIResponse> {
  const app = await TrackerDB.getApplicationByJobId(appId);
  const now = Date.now();
  const updates: any = {
    job_id: app?.job_id || appId,
    status,
    updated_at: now,
  };
  if (status === 'applied') updates.applied_at = now;
  if (status === 'hr_viewed') updates.hr_viewed_at = now;
  if (status === 'interviewed') updates.interviewed_at = now;
  if (status === 'offered') updates.offered_at = now;
  if (status === 'rejected') updates.rejected_at = now;

  const id = await TrackerDB.upsertApplication(
    app ? { ...app, ...updates } : ({ ...updates, created_at: now } as any),
  );
  return { type: 'TRACKER_UPDATED', application: { ...updates, id } as any };
}

async function handleMarkJobApplied(jobId: number): Promise<BackgroundUIResponse> {
  return handleUpdateTracker(jobId, 'applied');
}

async function handleGetStats(): Promise<BackgroundUIResponse> {
  const stats = await TrackerDB.getStats();
  return { type: 'STATS', stats };
}

// ============================================================
// File Text Extraction (Browser-side)
// ============================================================

async function extractPDFText(data: ArrayBuffer): Promise<string> {
  try {
    const pdfjsLib = await import('pdfjs-dist');
    pdfjsLib.GlobalWorkerOptions.workerSrc = '';

    const pdf = await pdfjsLib.getDocument({ data }).promise;
    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((item: any) => item.str).join(' ') + '\n';
    }
    return text.trim();
  } catch (err: any) {
    console.error('PDF extraction failed:', err);
    return '[PDF text extraction failed]';
  }
}

async function extractDocxText(data: ArrayBuffer): Promise<string> {
  try {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ arrayBuffer: data });
    return result.value.trim();
  } catch (err: any) {
    console.error('DOCX extraction failed:', err);
    return '[DOCX text extraction failed]';
  }
}
