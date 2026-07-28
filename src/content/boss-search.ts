// ============================================================
// Content Script: BOSS Search Results Page
// URL pattern: zhipin.com/web/geek/job*
// ============================================================

import type { ExtractedJob } from '../shared/types';
import { BOSS_SELECTORS } from '../shared/constants';
import { parseSalary } from '../shared/utils';

// ---- Extract Job Cards from Search Results ----

export function extractJobCards(): ExtractedJob[] {
  const jobs: ExtractedJob[] = [];

  // Try multiple selector strategies
  for (const sel of BOSS_SELECTORS.search.jobList) {
    const cards = document.querySelectorAll(sel);
    if (cards.length > 0) {
      cards.forEach((card) => {
        const job = extractSingleCard(card as HTMLElement);
        if (job && job.job_id_on_platform) jobs.push(job);
      });
      break; // Stop on first working selector
    }
  }

  return jobs;
}

function extractSingleCard(card: HTMLElement): ExtractedJob | null {
  try {
    // Job ID from data attribute
    let jobId = '';
    for (const attr of BOSS_SELECTORS.search.jobCardId) {
      jobId = card.getAttribute(attr) || '';
      if (jobId) break;
    }
    if (!jobId) return null;

    // Helper to find by multiple selectors
    const find = (selectors: string[]) => {
      for (const sel of selectors) {
        const el = card.querySelector(sel);
        if (el?.textContent?.trim()) return el.textContent.trim();
      }
      return '';
    };

    const findLink = (selectors: string[]) => {
      for (const sel of selectors) {
        const el = card.querySelector(sel);
        const href = el?.getAttribute('href');
        if (href) return href;
      }
      return '';
    };

    const salaryText = find(BOSS_SELECTORS.search.salary);
    const salary = parseSalary(salaryText);

    // Parse job info tags (city, experience, education)
    const infoEls = card.querySelectorAll(BOSS_SELECTORS.search.jobInfo[0]);
    const infoTexts = Array.from(infoEls).map((el) => el.textContent?.trim() || '');
    const city = infoTexts[0] || '';
    const experience = infoTexts[1] || '';
    const education = infoTexts.length > 2 ? infoTexts[2] : '';

    // Benefits
    const benefitEls = card.querySelectorAll(BOSS_SELECTORS.search.benefits[0]);
    const benefits = Array.from(benefitEls)
      .map((el) => el.textContent?.trim() || '')
      .filter(Boolean);

    // Tags
    const tagEls = card.querySelectorAll(BOSS_SELECTORS.search.tags[0]);
    const tags = Array.from(tagEls)
      .map((el) => el.textContent?.trim() || '')
      .filter(Boolean);

    return {
      platform: 'boss',
      job_id_on_platform: jobId,
      job_title: find(BOSS_SELECTORS.search.jobTitle),
      company_name: find(BOSS_SELECTORS.search.companyName),
      salary_min: salary.min,
      salary_max: salary.max,
      salary_months: salary.months,
      city,
      experience_required: experience,
      education_required: education,
      job_url: findLink(BOSS_SELECTORS.search.jobLink),
      benefits,
      tags,
      hr_name: find(BOSS_SELECTORS.search.hrName),
      hr_title: find(BOSS_SELECTORS.search.hrTitle),
      hr_last_active: find(BOSS_SELECTORS.search.hrLastActive),
      post_date: find(BOSS_SELECTORS.search.postDate),
      // Company info from tags
      company_size: '',
      company_industry: '',
    };
  } catch (err) {
    console.warn('Failed to extract job card:', err);
    return null;
  }
}

// ---- Observe DOM for new content ----

let observer: MutationObserver | null = null;

export function startObserving(callback: () => void): void {
  if (observer) return;

  observer = new MutationObserver(() => {
    callback();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

export function stopObserving(): void {
  observer?.disconnect();
  observer = null;
}
