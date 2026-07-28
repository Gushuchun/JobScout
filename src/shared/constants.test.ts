import { describe, it, expect } from 'vitest';
import {
  DEFAULT_BASE_URL,
  BOSS_SELECTORS,
  BOSS_URL_PATTERNS,
  APP_STATUS_LABELS,
  MATCH_LEVEL_LABELS,
  DB_NAME,
  DB_VERSION,
} from './constants';

describe('constants', () => {
  it('DEFAULT_BASE_URL is an OpenAI-compatible endpoint', () => {
    expect(DEFAULT_BASE_URL).toContain('https://');
    expect(DEFAULT_BASE_URL).toContain('completions');
  });

  it('BOSS_SELECTORS has all page type selectors', () => {
    expect(BOSS_SELECTORS.search.jobList.length).toBeGreaterThan(0);
    expect(BOSS_SELECTORS.search.jobTitle.length).toBeGreaterThan(0);
    expect(BOSS_SELECTORS.search.salary.length).toBeGreaterThan(0);
    expect(BOSS_SELECTORS.detail.jobDescription.length).toBeGreaterThan(0);
  });

  it('BOSS_URL_PATTERNS match correct URLs', () => {
    expect(BOSS_URL_PATTERNS.search.test('https://www.zhipin.com/web/geek/job?query=Go')).toBe(
      true,
    );
    expect(BOSS_URL_PATTERNS.detail.test('https://www.zhipin.com/job_detail/abc123.html')).toBe(
      true,
    );
    expect(BOSS_URL_PATTERNS.chat.test('https://www.zhipin.com/web/geek/chat')).toBe(true);
  });

  it('APP_STATUS_LABELS has all statuses', () => {
    expect(APP_STATUS_LABELS.pending).toBe('待投递');
    expect(APP_STATUS_LABELS.applied).toBe('已投递');
    expect(APP_STATUS_LABELS.hr_viewed).toBe('HR已查看');
    expect(APP_STATUS_LABELS.offered).toBe('已发Offer');
    expect(APP_STATUS_LABELS.rejected).toBe('已拒绝');
  });

  it('MATCH_LEVEL_LABELS has all levels', () => {
    expect(MATCH_LEVEL_LABELS.strong_recommend).toBe('强烈推荐');
    expect(MATCH_LEVEL_LABELS.recommend).toBe('推荐投递');
    expect(MATCH_LEVEL_LABELS.practice).toBe('练手');
  });

  it('DB_NAME and DB_VERSION are set', () => {
    expect(DB_NAME).toBe('ai-job-matcher');
    expect(DB_VERSION).toBeGreaterThan(0);
  });
});
