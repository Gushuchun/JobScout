// ============================================================
// AI Job Matcher — Constants & BOSS DOM Selectors
// ============================================================

// ---- LLM Provider Defaults ----

export const LLM_PROVIDERS = {
  deepseek: {
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1/chat/completions',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    defaultModel: 'deepseek-chat',
  },
  openai: {
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1/chat/completions',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo'],
    defaultModel: 'gpt-4o-mini',
  },
  zhipu: {
    name: '智谱 GLM',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    models: ['glm-4-flash', 'glm-4', 'glm-4-plus'],
    defaultModel: 'glm-4-flash',
  },
} as const;

// ---- IndexedDB ----

export const DB_NAME = 'ai-job-matcher';
export const DB_VERSION = 1;

// ---- BOSS Zhipin DOM Selectors ----

// BOSS 前端使用 Vue + scoped CSS，class 名可能变化。
// 这里提供多层回退策略的选择器。

export const BOSS_SELECTORS = {
  // Search result page: zhipin.com/web/geek/job*
  search: {
    // Job card container — multiple fallbacks
    jobList: [
      '.search-job-result ul li',
      '.job-list-box > li',
      '.job-card-wrap',
      '[class*="job-card"]',
    ],
    // Each card's unique ID attribute
    jobCardId: ['data-jobid', 'data-itemid', 'data-id'],
    // Job title
    jobTitle: [
      '.job-name > span',
      '.job-title',
      '[class*="job-name"] span',
    ],
    // Salary (colored red)
    salary: [
      '.salary',
      '.red',
      '[class*="salary"]',
    ],
    // Company name
    companyName: [
      '.company-name > a',
      '[class*="company-name"] a',
      'h3 a[href*="/company/"]',
    ],
    // Company tags (size, industry, etc.)
    companyTags: [
      '.company-tags span',
      '[class*="company-tag"]',
    ],
    // City, experience, education info
    jobInfo: [
      '.job-info > span',
      '[class*="job-info"] span',
    ],
    // Tags (skills, etc.)
    tags: [
      '.tag-list > li',
      '.tag-item',
      '[class*="tag-item"]',
    ],
    // Benefits / perks
    benefits: [
      '.info-desc .tag',
      '.job-tag-box span',
      '[class*="benefit"]',
    ],
    // HR info
    hrName: [
      '.info-public .name',
      '[class*="publisher-name"]',
    ],
    hrTitle: [
      '.info-public .title',
      '[class*="publisher-title"]',
    ],
    hrLastActive: [
      '.info-public .time',
      '[class*="publisher-time"]',
    ],
    // Post date
    postDate: [
      '.job-time',
      '[class*="publish-time"]',
    ],
    // Job link
    jobLink: [
      'a[href*="job_detail"]',
      '[class*="job-name"] a',
    ],
  },

  // Job detail page: zhipin.com/job_detail/*
  detail: {
    jobDescription: [
      '.job-sec-text',
      '.job-detail',
      '[class*="job-sec"] .text',
      '[class*="detail-content"]',
    ],
    companySection: [
      '.company-info',
      '[class*="company-info"]',
    ],
    companySize: [
      '.company-info li:first-child',
      '[class*="company-scale"]',
    ],
    companyIndustry: [
      '.company-info li:nth-child(2)',
      '[class*="company-industry"]',
    ],
    jobTitle: [
      '.name h1',
      '.job-name',
      '[class*="info-primary"] h1',
    ],
    salary: [
      '.name .salary',
      '.salary',
    ],
    benefits: [
      '.job-tag .tag',
      '[class*="benefit-tag"]',
    ],
  },

  // Chat page: zhipin.com/web/geek/chat*
  chat: {
    statusIndicator: [
      '[class*="status"]',
      '[class*="apply-status"]',
    ],
  },
};

// ---- BOSS URL Patterns ----

export const BOSS_URL_PATTERNS = {
  search: /\/web\/geek\/job/,
  detail: /\/job_detail\//,
  chat: /\/web\/geek\/chat/,
};

// ---- Salary Parsing Regex ----

export const SALARY_REGEX = /(\d+)[kK千]-(\d+)[kK千]/;
export const SALARY_MONTHS_REGEX = /(\d+)薪/;

// ---- Application Status Labels ----

export const APP_STATUS_LABELS: Record<string, string> = {
  pending: '待投递',
  applied: '已投递',
  hr_viewed: 'HR已查看',
  interviewed: '已面试',
  offered: '已发Offer',
  rejected: '已拒绝',
};

export const APP_STATUS_COLORS: Record<string, string> = {
  pending: 'text-gray-400 bg-gray-500/10',
  applied: 'text-blue-400 bg-blue-500/10',
  hr_viewed: 'text-yellow-400 bg-yellow-500/10',
  interviewed: 'text-purple-400 bg-purple-500/10',
  offered: 'text-green-400 bg-green-500/10',
  rejected: 'text-red-400 bg-red-500/10',
};

// ---- Match Level Labels ----

export const MATCH_LEVEL_LABELS: Record<string, string> = {
  strong_recommend: '强烈推荐',
  recommend: '推荐投递',
  try: '可尝试',
  practice: '练手',
};
