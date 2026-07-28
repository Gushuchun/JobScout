/**
 * Dashboard — Statistics overview with quick navigation cards.
 * Shows analyzed-job count, value/practice tier counts, application stats.
 */
import { useState, useEffect } from 'react';
import type { Stats } from '../../shared/types';

export default function Dashboard({ navigate }: { navigate: (p: any) => void }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_STATS' }, (res) => {
      if (res?.type === 'STATS') setStats(res.stats);
    });
  }, []);

  const cards = [
    { label: '已分析岗位', value: stats?.totalJobs ?? '-', color: 'text-blue-400', sub: '次' },
    { label: '有价值岗位', value: stats?.valueCount ?? '-', color: 'text-green-400', sub: '个' },
    { label: '已投递', value: stats?.appliedCount ?? '-', color: 'text-purple-400', sub: '次' },
    { label: '面试机会', value: stats?.offers ?? '-', color: 'text-amber-400', sub: '个' },
  ];

  return (
    <div className="p-4 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="card text-center">
            <div className={`text-2xl font-bold ${c.color}`}>{c.value}</div>
            <div className="text-xs text-slate-400 mt-1">
              {c.label}
              <span className="text-slate-600">{c.sub}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <button
          onClick={() => navigate({ key: 'resumes' })}
          className="card w-full text-left flex items-center gap-3 hover:border-indigo-500/50 transition-colors group"
        >
          <svg
            className="w-5 h-5 text-indigo-400 group-hover:scale-110 transition-transform"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <div>
            <div className="text-sm font-medium">简历管理</div>
            <div className="text-xs text-slate-500">上传简历，AI 分析</div>
          </div>
          <svg
            className="w-4 h-4 text-slate-600 ml-auto"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
        <button
          onClick={() => navigate({ key: 'matches' })}
          className="card w-full text-left flex items-center gap-3 hover:border-indigo-500/50 transition-colors group"
        >
          <svg
            className="w-5 h-5 text-green-400 group-hover:scale-110 transition-transform"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <div>
            <div className="text-sm font-medium">匹配结果</div>
            <div className="text-xs text-slate-500">查看 AI 评分和建议</div>
          </div>
          <svg
            className="w-4 h-4 text-slate-600 ml-auto"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
