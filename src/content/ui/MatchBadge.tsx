// ============================================================
// MatchBadge — Injects match score badges onto BOSS job cards
// ============================================================

import type { MatchResult } from '../../shared/types';

// Inject match badges into BOSS job cards (called from non-React content script)
export function injectMatchBadges(results: MatchResult[], jobIds: string[]): void {
  // Map job_id → match result
  const matchMap = new Map<string, MatchResult>();
  jobIds.forEach((id, i) => {
    if (results[i]) matchMap.set(id, results[i]);
  });

  // Find all job cards on page
  const cards = document.querySelectorAll('[data-jobid], [data-itemid], [data-id]');
  cards.forEach((card) => {
    const el = card as HTMLElement;
    let jobId = '';
    for (const attr of ['data-jobid', 'data-itemid', 'data-id']) {
      jobId = el.getAttribute(attr) || '';
      if (jobId) break;
    }

    const match = matchMap.get(jobId);
    if (!match) return;

    // Remove existing badge if any
    const existing = el.querySelector('.ajm-match-badge');
    existing?.remove();

    // Create badge
    const badge = document.createElement('div');
    badge.className = 'ajm-match-badge';
    const isValue = match.tier === 'value';
    badge.style.cssText = `
      position: absolute;
      top: 8px;
      right: 8px;
      background: ${isValue ? 'linear-gradient(135deg, #22c55e, #16a34a)' : 'linear-gradient(135deg, #3b82f6, #2563eb)'};
      color: white;
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 700;
      font-family: Inter, PingFang SC, sans-serif;
      z-index: 100;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
    `;
    badge.innerHTML = `
      <span style="font-size:14px;">${match.match_score}</span>
      <span style="opacity:0.9;">${isValue ? '分·有价值' : '分·练手'}</span>
    `;

    // Make card position relative for absolute badge
    const computed = window.getComputedStyle(el);
    if (computed.position === 'static') {
      el.style.position = 'relative';
    }

    el.appendChild(badge);

    // Click badge to expand
    badge.addEventListener('click', (e) => {
      e.stopPropagation();
      showTooltip(badge, match);
    });
  });
}

function showTooltip(badge: HTMLElement, match: MatchResult): void {
  const existing = document.querySelector('.ajm-match-tooltip');
  existing?.remove();

  const tooltip = document.createElement('div');
  tooltip.className = 'ajm-match-tooltip';
  tooltip.style.cssText = `
    position: fixed;
    background: #1e293b;
    border: 1px solid #334155;
    border-radius: 12px;
    padding: 16px;
    color: #f1f5f9;
    font-family: Inter, PingFang SC, sans-serif;
    font-size: 13px;
    z-index: 10000;
    max-width: 300px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.5);
    line-height: 1.6;
  `;

  tooltip.innerHTML = `
    <div style="font-weight:700;margin-bottom:8px;display:flex;justify-content:space-between;">
      <span>匹配详情</span>
      <span style="color:#6366f1;">${match.match_score}分</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:11px;color:#94a3b8;margin-bottom:8px;">
      <div>技能: <span style="color:#e2e8f0;">${match.skill_match}/30</span></div>
      <div>经验: <span style="color:#e2e8f0;">${match.experience_match}/25</span></div>
      <div>职责: <span style="color:#e2e8f0;">${match.responsibility_match}/20</span></div>
      <div>学历: <span style="color:#e2e8f0;">${match.education_match}/5</span></div>
      <div>城市: <span style="color:#e2e8f0;">${match.city_commute}/10</span></div>
      <div>薪资: <span style="color:#e2e8f0;">${match.salary_match}/10</span></div>
    </div>
    ${match.match_highlights?.length ? '<div style="font-size:11px;color:#22c55e;margin-bottom:4px;">✓ ' + match.match_highlights.join('<br/>✓ ') + '</div>' : ''}
    ${match.match_concerns?.length ? '<div style="font-size:11px;color:#f59e0b;">⚠ ' + match.match_concerns.join('<br/>⚠ ') + '</div>' : ''}
  `;

  // Position tooltip
  const rect = badge.getBoundingClientRect();
  tooltip.style.top = `${rect.bottom + 4}px`;
  tooltip.style.right = `${window.innerWidth - rect.right}px`;

  document.body.appendChild(tooltip);

  // Close on outside click
  const close = (e: MouseEvent) => {
    if (!tooltip.contains(e.target as Node)) {
      tooltip.remove();
      document.removeEventListener('click', close);
    }
  };
  setTimeout(() => document.addEventListener('click', close), 100);
}

export function removeMatchBadges(): void {
  document.querySelectorAll('.ajm-match-badge, .ajm-match-tooltip').forEach((el) => el.remove());
}
