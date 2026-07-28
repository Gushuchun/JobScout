// ============================================================
// AnalyzeButton — Individual "Analyze" button per job card
// ============================================================

import type { ExtractedJob } from '../../shared/types';

export function injectAnalyzeButtons(
  jobs: ExtractedJob[],
  onAnalyze: (job: ExtractedJob) => void,
): void {
  const cards = document.querySelectorAll('[data-jobid], [data-itemid]');
  cards.forEach((card) => {
    const el = card as HTMLElement;
    let jobId = '';
    for (const attr of ['data-jobid', 'data-itemid']) {
      jobId = el.getAttribute(attr) || '';
      if (jobId) break;
    }

    const job = jobs.find((j) => j.job_id_on_platform === jobId);
    if (!job) return;

    // Check if button already exists
    if (el.querySelector('.ajm-analyze-btn')) return;

    const btn = document.createElement('button');
    btn.className = 'ajm-analyze-btn';
    btn.style.cssText = `
      background: transparent;
      border: 1px solid #6366f1;
      color: #818cf8;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      cursor: pointer;
      font-family: PingFang SC, sans-serif;
      transition: all 0.2s;
      margin-left: 8px;
    `;
    btn.textContent = 'AI 分析';
    btn.addEventListener('mouseenter', () => {
      btn.style.background = '#6366f1';
      btn.style.color = 'white';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.background = 'transparent';
      btn.style.color = '#818cf8';
    });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      btn.textContent = '分析中...';
      btn.disabled = true;
      onAnalyze(job);
    });

    // Insert after title or in action area
    const titleArea =
      el.querySelector('[class*="job-name"]') || el.querySelector('[class*="job-title"]');
    if (titleArea) {
      titleArea.appendChild(btn);
    }
  });
}
