// ============================================================
// Agent: job_matcher — Structured job-candidate matching
// Ported from Python agent_hub/job_matcher/
// ============================================================

import type { AgentConfig } from '../agent-engine/engine';
import { searchCompanyTool } from '../tools/search-company';

const SYSTEM_PROMPT = `You are a senior technical recruiter. Evaluate whether a candidate should apply to a specific job.

You have a 'search_company' tool. Use it when evaluating value-tier jobs to research the company.

Workflow: 1. Judge fit → 2. Decide tier (value/practice) → 3. Search company if value → 4. Score.`;

const MATCH_TEMPLATE = `=== RESUME ANALYSIS ===
{analysis_text}

=== JOB ===
Title: {job_title}
Company: {company_name}
Location: {city}
Salary: {salary_min}K - {salary_max}K
Experience Required: {experience_required}
Description: {job_description}

Judge tier (value or practice), search company if value, then produce final report.`;

const FINAL_REPORT_PROMPT = `Produce final evaluation as JSON:
{
  "skill_match": <0-30>,
  "experience_match": <0-25>,
  "responsibility_match": <0-20>,
  "education_match": <0-5>,
  "city_commute": <0-10>,
  "salary_match": <0-10>,
  "tier": "value" | "practice",
  "match_highlights": [<3-5 specific strengths>],
  "match_concerns": [<2-3 gaps or risks>],
  "analysis_summary": "<1-2 sentence verdict>"
}
Output ONLY JSON.`;

// Combined: system prompt + final report instruction
const FULL_SYSTEM_PROMPT = `${SYSTEM_PROMPT}\n\n${FINAL_REPORT_PROMPT}`;

export const jobMatcherConfig: AgentConfig = {
  name: 'job_matcher',
  systemPrompt: FULL_SYSTEM_PROMPT,
  userPromptTemplate: MATCH_TEMPLATE,
  tools: [searchCompanyTool],
  temperature: 0.3,
  maxToolIterations: 2,
  streaming: false,
};
