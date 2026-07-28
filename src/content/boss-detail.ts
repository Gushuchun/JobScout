// ============================================================
// Content Script: BOSS Job Detail Page
// URL pattern: zhipin.com/job_detail/*
// ============================================================

import type { ExtractedJob } from '../shared/types';
import { BOSS_SELECTORS } from '../shared/constants';
import { parseSalary } from '../shared/utils';

export function extractJobDetail(): ExtractedJob | null {
  try {
    const find = (selectors: string[]) => {
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el?.textContent?.trim()) return el.textContent.trim();
      }
      return '';
    };

    const findAll = (selectors: string[]) => {
      for (const sel of selectors) {
        const els = document.querySelectorAll(sel);
        if (els.length > 0)
          return Array.from(els)
            .map((el) => el.textContent?.trim() || '')
            .filter(Boolean);
      }
      return [];
    };

    // Job ID from URL
    const urlMatch = window.location.pathname.match(/job_detail\/([^.]+)/);
    const jobId = urlMatch ? urlMatch[1] : '';

    const salaryText = find(BOSS_SELECTORS.detail.salary);
    const salary = parseSalary(salaryText);

    // Full job description
    let description = '';
    for (const sel of BOSS_SELECTORS.detail.jobDescription) {
      const el = document.querySelector(sel);
      if (el?.textContent?.trim()) {
        description = el.textContent.trim();
        break;
      }
    }

    // Company info
    const companySize = find(BOSS_SELECTORS.detail.companySize);
    const companyIndustry = find(BOSS_SELECTORS.detail.companyIndustry);

    return {
      platform: 'boss',
      job_id_on_platform: jobId,
      job_title: find(BOSS_SELECTORS.detail.jobTitle),
      company_name: find(BOSS_SELECTORS.search.companyName),
      company_size: companySize,
      company_industry: companyIndustry,
      salary_min: salary.min,
      salary_max: salary.max,
      salary_months: salary.months,
      city: '',
      experience_required: '',
      education_required: '',
      job_description: description,
      job_url: window.location.href,
      benefits: findAll(BOSS_SELECTORS.detail.benefits),
      tags: [],
    };
  } catch (err) {
    console.warn('Failed to extract job detail:', err);
    return null;
  }
}
