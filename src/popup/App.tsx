/**
 * App — Root popup component with bottom tab navigation.
 * Routes between Dashboard, Resumes, Matches, Tracker, and Settings.
 */
import { useState, useCallback, type ComponentType } from 'react';
import Dashboard from './pages/Dashboard';
import Resumes from './pages/Resumes';
import ResumeDetail from './pages/ResumeDetail';
import Preferences from './pages/Preferences';
import Matches from './pages/Matches';
import Tracker from './pages/Tracker';
import Settings from './pages/Settings';

type Page =
  | { key: 'dashboard' }
  | { key: 'resumes' }
  | { key: 'resume-detail'; id: number }
  | { key: 'preferences' }
  | { key: 'matches' }
  | { key: 'tracker' }
  | { key: 'settings' };

const NAV_ITEMS: { key: Page['key']; label: string; icon: string }[] = [
  {
    key: 'dashboard',
    label: '仪表盘',
    icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
  },
  {
    key: 'resumes',
    label: '简历',
    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  },
  { key: 'matches', label: '匹配', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' },
  {
    key: 'tracker',
    label: '投递',
    icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01',
  },
  {
    key: 'settings',
    label: '配置',
    icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
  },
];

export default function App() {
  const [page, setPage] = useState<Page>({ key: 'dashboard' });

  const navigate = useCallback((p: Page) => setPage(p), []);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 border-b border-slate-700/50 bg-slate-900/80 backdrop-blur">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            AI Job Matcher
          </h1>
          <span className="text-xs text-slate-500">v1.0</span>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto">
        {page.key === 'dashboard' && <Dashboard navigate={navigate} />}
        {page.key === 'resumes' && <Resumes navigate={navigate} />}
        {page.key === 'resume-detail' && (
          <ResumeDetail id={(page as any).id} onBack={() => navigate({ key: 'resumes' })} />
        )}
        {page.key === 'preferences' && <Preferences onBack={() => window.history.back()} />}
        {page.key === 'matches' && <Matches />}
        {page.key === 'tracker' && <Tracker />}
        {page.key === 'settings' && <Settings />}
      </main>

      {/* Bottom Nav */}
      <nav className="flex-shrink-0 flex border-t border-slate-700/50 bg-slate-900/80 backdrop-blur">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            onClick={() =>
              navigate(
                item.key === 'dashboard'
                  ? { key: 'dashboard' }
                  : item.key === 'resumes'
                    ? { key: 'resumes' }
                    : item.key === 'matches'
                      ? { key: 'matches' }
                      : item.key === 'tracker'
                        ? { key: 'tracker' }
                        : { key: 'settings' },
              )
            }
            className={`flex-1 flex flex-col items-center py-2 text-xs transition-colors ${
              page.key === item.key || (item.key === 'resumes' && page.key === 'resume-detail')
                ? 'text-indigo-400'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <svg
              className="w-5 h-5 mb-0.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={item.icon} />
            </svg>
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
