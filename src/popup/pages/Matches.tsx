/**
 * Matches — Job matching results browser with value/practice tier tabs.
 * Shows AI match scores, dimension breakdowns, and quick-apply actions.
 */
import { useState, useEffect } from 'react';
import type { Job } from '../../shared/types';
import {
  formatSalary,
  getMatchLevelLabel,
  getMatchLevelColor,
  getScoreBarColor,
} from '../../shared/utils';
import { APP_STATUS_LABELS, APP_STATUS_COLORS } from '../../shared/constants';

export default function Matches() {
  const [matches, setMatches] = useState<Job[]>([]);
  const [tier, setTier] = useState<string>('value');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadMatches();
  }, [tier]);

  const loadMatches = () => {
    setLoading(true);
    chrome.runtime.sendMessage({ type: 'GET_MATCHES', filters: { tier, limit: 50 } }, (res) => {
      if (res?.type === 'MATCHES_LIST') setMatches(res.matches);
      setLoading(false);
    });
  };

  const handleMarkApplied = (jobId: number) => {
    chrome.runtime.sendMessage({ type: 'MARK_JOB_APPLIED', jobId });
    loadMatches();
  };

  const openInBoss = (jobUrl?: string) => {
    if (jobUrl) {
      chrome.tabs.create({
        url: jobUrl.startsWith('http') ? jobUrl : `https://zhipin.com${jobUrl}`,
      });
    }
  };

  return (
    <div className="p-4 space-y-3">
      <h2 className="text-sm font-semibold text-slate-300">匹配结果</h2>

      {/* Tier tabs */}
      <div className="flex gap-1 bg-slate-800 rounded-lg p-1">
        {['value', 'practice'].map((t) => (
          <button
            key={t}
            onClick={() => setTier(t)}
            className={`flex-1 py-1.5 text-xs rounded-md font-medium transition-colors ${
              tier === t ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t === 'value' ? '有价值' : '练手'}
          </button>
        ))}
      </div>

      {loading && <div className="text-center py-4 text-slate-500 text-xs">加载中...</div>}

      {matches.length === 0 && !loading && (
        <div className="text-center py-8 text-slate-500 text-xs">
          <svg
            className="w-10 h-10 mx-auto mb-2 text-slate-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <p>暂无匹配结果</p>
          <p className="text-slate-600 mt-1">在 BOSS 搜索页点击"分析本页"</p>
        </div>
      )}

      {matches.map((job) => (
        <div key={job.id} className="card space-y-2">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div
                className="text-sm font-medium text-slate-200 truncate cursor-pointer hover:text-indigo-400"
                onClick={() => openInBoss(job.job_url)}
              >
                {job.job_title}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">{job.company_name}</div>
            </div>
            <div className="text-right flex-shrink-0 ml-2">
              <div className={`text-lg font-bold ${getMatchLevelColor(job.match_score, job.tier)}`}>
                {job.match_score}
              </div>
              <div className="text-xs text-slate-500">分</div>
            </div>
          </div>

          {/* Score bar */}
          <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${getScoreBarColor(job.match_score)}`}
              style={{ width: `${job.match_score}%` }}
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            {job.city && <span>{job.city}</span>}
            <span>{formatSalary(job.salary_min, job.salary_max, job.salary_months)}</span>
            <span className={getMatchLevelColor(job.match_score, job.tier)}>
              {getMatchLevelLabel(job.match_score, job.tier)}
            </span>
          </div>

          {job.match_highlights?.[0] && (
            <div className="text-xs text-green-400/80">✓ {job.match_highlights[0]}</div>
          )}

          <div className="flex gap-2">
            <button onClick={() => openInBoss(job.job_url)} className="btn-ghost text-xs flex-1">
              查看岗位
            </button>
            <button
              onClick={() => handleMarkApplied(job.id!)}
              className="btn-primary text-xs flex-1"
            >
              标记已投递
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
