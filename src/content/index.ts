// ============================================================
// Content Script Entry Point
// Loaded on all zhipin.com pages
// ============================================================

import { BOSS_URL_PATTERNS } from '../shared/constants';
import { extractJobCards, startObserving, stopObserving } from './boss-search';
import { extractJobDetail } from './boss-detail';
import { injectBatchButton, removeBatchButton } from './ui/BatchBar';
import { injectMatchBadges, removeMatchBadges } from './ui/MatchBadge';
import { injectScoreOverlay, removeScoreOverlay } from './ui/ScoreOverlay';
import type { BackgroundMessage } from '../shared/messages';

// ---- Route by URL pattern ----

function getPageType(): 'search' | 'detail' | 'chat' | 'other' {
  const url = window.location.href;
  if (BOSS_URL_PATTERNS.search.test(url)) return 'search';
  if (BOSS_URL_PATTERNS.detail.test(url)) return 'detail';
  if (BOSS_URL_PATTERNS.chat.test(url)) return 'chat';
  return 'other';
}

// ---- Initialization ----

function init() {
  const pageType = getPageType();

  switch (pageType) {
    case 'search':
      initSearchPage();
      break;
    case 'detail':
      initDetailPage();
      break;
    case 'chat':
      initChatPage();
      break;
  }
}

// ---- Search Page ----

function initSearchPage() {
  // Inject batch analyze button
  injectBatchButton(() => {
    const jobs = extractJobCards();
    if (jobs.length === 0) {
      alert('未检测到岗位数据，请等待页面加载完成');
      return;
    }
    // Trigger analysis via background
    chrome.runtime.sendMessage({
      type: 'EXTRACT_JOBS',
      jobs,
    });
    // Also request page analysis with resume/preference
    chrome.storage.local
      .get(['active_resume_id', 'active_preference_id'])
      .then(({ active_resume_id, active_preference_id }) => {
        if (active_resume_id && active_preference_id) {
          chrome.runtime.sendMessage({
            type: 'ANALYZE_PAGE',
            resumeId: active_resume_id,
            preferenceId: active_preference_id,
          });
        }
      });
  });

  // Watch for DOM changes (SPA navigation, new search results)
  startObserving(() => {
    injectBatchButton(() => {
      const jobs = extractJobCards();
      chrome.storage.local
        .get(['active_resume_id', 'active_preference_id'])
        .then(({ active_resume_id, active_preference_id }) => {
          if (active_resume_id && active_preference_id) {
            chrome.runtime.sendMessage({
              type: 'ANALYZE_PAGE',
              resumeId: active_resume_id,
              preferenceId: active_preference_id,
            });
          }
        });
    });
  });
}

// ---- Detail Page ----

function initDetailPage() {
  // Inject analyze button + score overlay container
  injectScoreOverlay(async () => {
    const job = extractJobDetail();
    if (!job) return;

    chrome.storage.local.get('active_resume_id').then(async ({ active_resume_id }) => {
      if (!active_resume_id) return;
      chrome.runtime.sendMessage(
        { type: 'ANALYZE_SINGLE', job, resumeId: active_resume_id },
        (response: BackgroundMessage) => {
          if (response.type === 'SINGLE_MATCH_RESULT') {
            updateScoreOverlay(response.result);
          }
        },
      );
    });
  });
}

// ---- Chat Page ----

function initChatPage() {
  // Future: auto-detect application status changes
  console.log('[AI Job Matcher] Chat page detected');
}

// ---- Message Listener (receive match results from background) ----

chrome.runtime.onMessage.addListener((message: BackgroundMessage) => {
  if (message.type === 'MATCH_RESULTS') {
    injectMatchBadges(message.results, message.jobIds);
  }
  if (message.type === 'SINGLE_MATCH_RESULT') {
    updateScoreOverlay(message.result);
  }
  if (message.type === 'CACHED_MATCH') {
    // Show cached result
  }
});

// ---- Utility ----

function updateScoreOverlay(result: any) {
  const container = document.getElementById('ajm-score-overlay');
  if (container) {
    container.innerHTML = `
      <div style="background:#1e293b;border-radius:12px;padding:16px;color:#f1f5f9;font-family:Inter,sans-serif;box-shadow:0 4px 24px rgba(0,0,0,0.4);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span style="font-weight:700;font-size:16px;">AI 匹配分析</span>
          <span style="background:${result.tier === 'value' ? '#22c55e' : '#3b82f6'};padding:2px 8px;border-radius:6px;font-size:12px;font-weight:600;">
            ${result.tier === 'value' ? '有价值' : '练手'}
          </span>
        </div>
        <div style="font-size:28px;font-weight:800;color:#6366f1;margin-bottom:8px;">${result.match_score}分</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:12px;color:#94a3b8;">
          <div>技能匹配: ${result.skill_match}/30</div>
          <div>经验匹配: ${result.experience_match}/25</div>
          <div>职责匹配: ${result.responsibility_match}/20</div>
          <div>学历匹配: ${result.education_match}/5</div>
          <div>城市通勤: ${result.city_commute}/10</div>
          <div>薪资匹配: ${result.salary_match}/10</div>
        </div>
        <p style="margin-top:8px;font-size:13px;color:#cbd5e1;line-height:1.4;">${result.analysis_summary}</p>
      </div>
    `;
    container.style.display = 'block';
  }
}

// ---- Start ----

init();
