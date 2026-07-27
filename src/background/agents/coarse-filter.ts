// ============================================================
// Agent: coarse_filter — Batch job relevance filtering
// Ported from Python agent_hub/coarse_filter/
// ============================================================

import type { AgentConfig } from '../agent-engine/engine';

const SYSTEM_PROMPT = `You are a lenient job relevance filter. Judge if a job listing is worth a closer look for a candidate.
When in doubt, KEEP it (return True). Only reject jobs that are clearly irrelevant (wrong profession, different industry entirely).`;

const JUDGE_TEMPLATE = `Candidate: {resume_text}

Rate each of the following {job_count} jobs. Return ONLY a JSON array of booleans (true=relevant, false=irrelevant).

{job_list}

Output format: [true, false, true, ...]`;

export const coarseFilterConfig: AgentConfig = {
  name: 'coarse_filter',
  systemPrompt: SYSTEM_PROMPT,
  userPromptTemplate: JUDGE_TEMPLATE,
  tools: [],
  temperature: 0.2,
  maxToolIterations: 0,
  streaming: false,
};
