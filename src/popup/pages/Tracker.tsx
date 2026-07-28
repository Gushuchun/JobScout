/**
 * Tracker — Application status management.
 * Stats cards + status progression for pending → applied → HR viewed → interviewed → offered.
 */
import { useState, useEffect } from 'react';
import type { Application } from '../../shared/types';
import { APP_STATUS_LABELS, APP_STATUS_COLORS } from '../../shared/constants';
import { timeAgo } from '../../shared/utils';

const STATUS_ORDER = [
  'pending',
  'applied',
  'hr_viewed',
  'interviewed',
  'offered',
  'rejected',
] as const;

export default function Tracker() {
  const [apps, setApps] = useState<Application[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    chrome.runtime.sendMessage({ type: 'GET_APPLICATIONS' }, (res) => {
      if (res?.type === 'APPLICATIONS_LIST') setApps(res.applications);
    });
    chrome.runtime.sendMessage({ type: 'GET_STATS' }, (res) => {
      if (res?.type === 'STATS') {
        setStats({
          applied: res.stats.appliedCount,
          hr_viewed: res.stats.hrViewed,
          offers: res.stats.offers,
        });
      }
    });
  };

  const handleStatusChange = (appId: number, status: string) => {
    chrome.runtime.sendMessage({ type: 'UPDATE_TRACKER', appId, status }, () => loadData());
  };

  return (
    <div className="p-4 space-y-3">
      <h2 className="text-sm font-semibold text-slate-300">投递追踪</h2>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="card text-center py-2">
          <div className="text-lg font-bold text-blue-400">{stats.applied || 0}</div>
          <div className="text-xs text-slate-500">已投递</div>
        </div>
        <div className="card text-center py-2">
          <div className="text-lg font-bold text-yellow-400">{stats.hr_viewed || 0}</div>
          <div className="text-xs text-slate-500">HR查看</div>
        </div>
        <div className="card text-center py-2">
          <div className="text-lg font-bold text-green-400">{stats.offers || 0}</div>
          <div className="text-xs text-slate-500">Offer</div>
        </div>
      </div>

      {apps.length === 0 ? (
        <div className="text-center py-8 text-slate-500 text-xs">还没有投递记录</div>
      ) : (
        apps.map((app) => (
          <div key={app.id} className="card">
            <div className="flex items-center justify-between mb-2">
              <span
                className={`text-xs px-2 py-0.5 rounded ${APP_STATUS_COLORS[app.status] || ''}`}
              >
                {APP_STATUS_LABELS[app.status] || app.status}
              </span>
              <span className="text-xs text-slate-600">{timeAgo(app.updated_at)}</span>
            </div>
            {/* Status progression */}
            <div className="flex gap-1">
              {STATUS_ORDER.filter((s) => s !== 'rejected').map((status) => (
                <button
                  key={status}
                  onClick={() => handleStatusChange(app.job_id, status)}
                  disabled={app.status === status}
                  className={`flex-1 py-1 text-xs rounded transition-colors ${
                    app.status === status
                      ? 'bg-indigo-500 text-white'
                      : STATUS_ORDER.indexOf(app.status) > STATUS_ORDER.indexOf(status)
                        ? 'bg-slate-700/50 text-slate-600 cursor-not-allowed'
                        : 'bg-slate-700 text-slate-400 hover:bg-indigo-500/20 hover:text-indigo-300'
                  }`}
                >
                  {APP_STATUS_LABELS[status]}
                </button>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
