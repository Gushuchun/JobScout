/**
 * SidePanel — Real-time job matching panel that opens alongside BOSS pages.
 * Shows matched jobs with scores, filtering, and one-click status updates.
 * Auto-refreshes when new match results arrive from the content script.
 */
import { useState, useEffect, useCallback } from 'react';
import type { Job } from '../shared/types';
import { formatSalary, getMatchLevelLabel, getScoreBarColor } from '../shared/utils';

export default function SidePanel() {
  const [matches, setMatches] = useState<Job[]>([]);
  const [tier, setTier] = useState<string>('value');
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<{
    totalMatches: number;
    valueCount: number;
    practiceCount: number;
    appliedCount: number;
  } | null>(null);

  const loadData = useCallback(() => {
    setLoading(true);
    chrome.runtime.sendMessage({ type: 'GET_MATCHES', filters: { tier, limit: 100 } }, (res) => {
      if (res?.type === 'MATCHES_LIST') setMatches(res.matches);
      setLoading(false);
    });
    chrome.runtime.sendMessage({ type: 'GET_STATS' }, (res) => {
      if (res?.type === 'STATS') setStats(res.stats);
    });
  }, [tier]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Listen for updates from content script
  useEffect(() => {
    const listener = (msg: any) => {
      if (msg.type === 'MATCH_RESULTS') loadData();
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, [loadData]);

  const filtered = matches.filter(
    (j) =>
      !searchText ||
      j.job_title?.toLowerCase().includes(searchText.toLowerCase()) ||
      j.company_name?.toLowerCase().includes(searchText.toLowerCase()),
  );

  const handleMarkApplied = (jobId: number) => {
    chrome.runtime.sendMessage({ type: 'MARK_JOB_APPLIED', jobId });
    loadData();
  };

  const openJob = (job: Job) => {
    if (job.job_url) {
      chrome.tabs.create({
        url: job.job_url.startsWith('http') ? job.job_url : `https://zhipin.com${job.job_url}`,
      });
    }
  };

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 border-b border-slate-700/50 bg-slate-900/80">
        <h1 className="text-base font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
          AI Job Matcher
        </h1>
        <p className="text-xs text-slate-500">实时匹配面板 · 浏览BOSS时自动分析</p>
      </header>

      {/* Stats bar */}
      {stats && (
        <div className="flex-shrink-0 flex gap-4 px-4 py-2 border-b border-slate-700/30 text-xs text-slate-400">
          <span>
            匹配: <strong className="text-slate-200">{stats.totalMatches}</strong>
          </span>
          <span>
            有价值: <strong className="text-green-400">{stats.valueCount}</strong>
          </span>
          <span>
            练手: <strong className="text-blue-400">{stats.practiceCount}</strong>
          </span>
          <span>
            已投: <strong className="text-purple-400">{stats.appliedCount}</strong>
          </span>
        </div>
      )}

      {/* Search + Filter */}
      <div className="flex-shrink-0 px-4 py-2 flex gap-2">
        <input
          className="input-field flex-1"
          placeholder="搜索岗位或公司..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
        <select className="input-field w-24" value={tier} onChange={(e) => setTier(e.target.value)}>
          <option value="value">有价值</option>
          <option value="practice">练手</option>
        </select>
        <button onClick={loadData} disabled={loading} className="btn-ghost text-xs">
          <svg
            className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {/* Job list */}
      <main className="flex-1 overflow-y-auto px-4 py-2 space-y-2">
        {matches.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <svg
              className="w-12 h-12 mx-auto mb-3 text-slate-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <p className="text-sm">暂无匹配结果</p>
            <p className="text-xs text-slate-600 mt-1">在 BOSS 直聘搜索页面点击"AI 分析本页岗位"</p>
          </div>
        ) : (
          filtered.map((job) => (
            <div
              key={job.id}
              className="card cursor-pointer hover:border-indigo-500/30 transition-colors"
              onClick={() => openJob(job)}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-200 truncate">{job.job_title}</div>
                  <div className="text-xs text-slate-400">{job.company_name}</div>
                </div>
                <div className="text-right flex-shrink-0 ml-3">
                  <div className="text-lg font-bold text-indigo-400">{job.match_score}</div>
                  <div className="text-xs text-slate-500">分</div>
                </div>
              </div>

              {/* Score bar */}
              <div className="h-1 bg-slate-700 rounded-full mb-2 overflow-hidden">
                <div
                  className={`h-full rounded-full ${getScoreBarColor(job.match_score)}`}
                  style={{ width: `${job.match_score}%` }}
                />
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-slate-400 mb-2">
                {job.city && <span>📍 {job.city}</span>}
                <span>💰 {formatSalary(job.salary_min, job.salary_max)}</span>
                <span className={job.tier === 'value' ? 'text-green-400' : 'text-blue-400'}>
                  {getMatchLevelLabel(job.match_score, job.tier)}
                </span>
              </div>

              {job.match_highlights?.[0] && (
                <div className="text-xs text-green-400/70 truncate">
                  ✓ {job.match_highlights[0]}
                </div>
              )}

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleMarkApplied(job.id!);
                }}
                className="mt-2 btn-primary text-xs w-full"
              >
                标记已投递
              </button>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
