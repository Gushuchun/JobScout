/**
 * Preferences — Job search preference management.
 * CRUD for multi-profile preferences: target cities, job titles, industries,
 * salary range, work schedule, outsourcing exclusion, remote preference, tier caps.
 */
import { useState, useEffect } from 'react';
import type { Preference } from '../../shared/types';

const DEFAULT_PREF: Preference = {
  name: '',
  target_cities: [],
  target_job_titles: [],
  preferred_industries: [],
  benefits_required: [],
  min_salary: 0,
  work_schedule: 'double',
  exclude_outsourcing: true,
  outsourcing_whitelist: [],
  accept_remote: false,
  practice_count: 8,
  value_count: 15,
  is_active: true,
  created_at: Date.now(),
  updated_at: Date.now(),
};

const COMMON_CITIES = ['深圳', '北京', '上海', '广州', '杭州', '成都', '武汉', '南京'];
const COMMON_INDUSTRIES = [
  '互联网',
  '金融',
  '人工智能',
  '电商',
  '教育',
  '医疗',
  '游戏',
  '企业服务',
];

export default function Preferences({ onBack }: { onBack: () => void }) {
  const [prefs, setPrefs] = useState<Preference[]>([]);
  const [editing, setEditing] = useState<Preference>({ ...DEFAULT_PREF });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadPrefs();
  }, []);

  const loadPrefs = () => {
    chrome.runtime.sendMessage({ type: 'GET_PREFERENCES' }, (res) => {
      if (res?.type === 'PREFERENCES_LIST') setPrefs(res.preferences);
    });
  };

  const handleSave = () => {
    if (!editing.name.trim()) {
      alert('请输入偏好名称');
      return;
    }
    chrome.runtime.sendMessage({ type: 'SAVE_PREFERENCE', pref: editing }, () => {
      setShowForm(false);
      loadPrefs();
    });
  };

  const handleDelete = (id: number) => {
    if (!confirm('确定删除此偏好？')) return;
    chrome.runtime.sendMessage({ type: 'DELETE_PREFERENCE', id }, () => loadPrefs());
  };

  const toggleTag = (arr: string[], val: string): string[] =>
    arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val];

  if (showForm) {
    return (
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setShowForm(false)} className="btn-ghost text-xs">
            取消
          </button>
          <h2 className="text-sm font-semibold text-slate-300">编辑偏好</h2>
        </div>

        <input
          className="input-field"
          placeholder="偏好名称 (如：深圳后端)"
          value={editing.name}
          onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))}
        />

        <div>
          <label className="text-xs text-slate-400 block mb-1">目标城市</label>
          <div className="flex flex-wrap gap-1">
            {COMMON_CITIES.map((c) => (
              <button
                key={c}
                onClick={() =>
                  setEditing((p) => ({ ...p, target_cities: toggleTag(p.target_cities, c) }))
                }
                className={`text-xs px-2 py-1 rounded ${editing.target_cities.includes(c) ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-slate-400'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs text-slate-400 block mb-1">目标岗位（逗号分隔）</label>
          <input
            className="input-field"
            placeholder="Go开发,后端工程师,架构师"
            value={editing.target_job_titles.join(',')}
            onChange={(e) =>
              setEditing((p) => ({
                ...p,
                target_job_titles: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              }))
            }
          />
        </div>

        <div>
          <label className="text-xs text-slate-400 block mb-1">偏好行业</label>
          <div className="flex flex-wrap gap-1">
            {COMMON_INDUSTRIES.map((c) => (
              <button
                key={c}
                onClick={() =>
                  setEditing((p) => ({
                    ...p,
                    preferred_industries: toggleTag(p.preferred_industries, c),
                  }))
                }
                className={`text-xs px-2 py-1 rounded ${editing.preferred_industries.includes(c) ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-slate-400'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-slate-400 block mb-1">最低薪资 (K)</label>
            <input
              type="number"
              className="input-field"
              value={editing.min_salary || ''}
              onChange={(e) =>
                setEditing((p) => ({ ...p, min_salary: parseInt(e.target.value) || 0 }))
              }
            />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">期望薪资范围 (K)</label>
            <div className="flex gap-1">
              <input
                type="number"
                className="input-field w-1/2"
                placeholder="15"
                value={editing.expected_salary_min || ''}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    expected_salary_min: parseInt(e.target.value) || undefined,
                  }))
                }
              />
              <input
                type="number"
                className="input-field w-1/2"
                placeholder="30"
                value={editing.expected_salary_max || ''}
                onChange={(e) =>
                  setEditing((p) => ({
                    ...p,
                    expected_salary_max: parseInt(e.target.value) || undefined,
                  }))
                }
              />
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs text-slate-400 block mb-1">工作制度</label>
          <div className="flex gap-2">
            {['double', 'single'].map((s) => (
              <button
                key={s}
                onClick={() => setEditing((p) => ({ ...p, work_schedule: s as any }))}
                className={`text-xs px-3 py-1 rounded ${editing.work_schedule === s ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-slate-400'}`}
              >
                {s === 'double' ? '双休' : '单休'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400">排除外包公司</span>
          <button
            onClick={() =>
              setEditing((p) => ({ ...p, exclude_outsourcing: !p.exclude_outsourcing }))
            }
            className={`w-8 h-4 rounded-full transition-colors ${editing.exclude_outsourcing ? 'bg-indigo-500' : 'bg-slate-600'}`}
          >
            <div
              className={`w-3 h-3 rounded-full bg-white transition-transform m-0.5 ${editing.exclude_outsourcing ? 'translate-x-4' : ''}`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400">接受远程</span>
          <button
            onClick={() => setEditing((p) => ({ ...p, accept_remote: !p.accept_remote }))}
            className={`w-8 h-4 rounded-full transition-colors ${editing.accept_remote ? 'bg-indigo-500' : 'bg-slate-600'}`}
          >
            <div
              className={`w-3 h-3 rounded-full bg-white transition-transform m-0.5 ${editing.accept_remote ? 'translate-x-4' : ''}`}
            />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-slate-400 block mb-1">练手岗位数</label>
            <input
              type="number"
              className="input-field"
              value={editing.practice_count}
              min={0}
              max={50}
              onChange={(e) =>
                setEditing((p) => ({ ...p, practice_count: parseInt(e.target.value) || 0 }))
              }
            />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">有价值岗位数</label>
            <input
              type="number"
              className="input-field"
              value={editing.value_count}
              min={0}
              max={50}
              onChange={(e) =>
                setEditing((p) => ({ ...p, value_count: parseInt(e.target.value) || 0 }))
              }
            />
          </div>
        </div>

        <button onClick={handleSave} className="btn-primary w-full">
          保存偏好
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-300">求职偏好</h2>
        <button
          onClick={() => {
            setEditing({ ...DEFAULT_PREF });
            setShowForm(true);
          }}
          className="btn-primary text-xs"
        >
          新建
        </button>
      </div>

      {prefs.length === 0 ? (
        <div className="text-center py-8 text-slate-500 text-xs">还没有偏好配置</div>
      ) : (
        prefs.map((p) => (
          <div key={p.id} className="card">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-sm font-medium text-slate-200">{p.name}</span>
                <div className="text-xs text-slate-500 mt-1">
                  {p.target_cities?.join('、') || '不限城市'} · {'>='}
                  {p.min_salary}K · {p.work_schedule === 'double' ? '双休' : '单休'}
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {p.target_job_titles?.slice(0, 3).map((t) => (
                    <span
                      key={t}
                      className="text-xs px-1.5 py-0.5 rounded bg-slate-700 text-slate-400"
                    >
                      {t}
                    </span>
                  ))}
                  {p.target_job_titles?.length > 3 && (
                    <span className="text-xs text-slate-600">
                      +{p.target_job_titles.length - 3}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  练手: {p.practice_count} · 有价值: {p.value_count}
                  {p.exclude_outsourcing && ' · 排除外包'}
                  {p.accept_remote && ' · 接受远程'}
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => {
                    setEditing(p);
                    setShowForm(true);
                  }}
                  className="btn-ghost text-xs"
                >
                  编辑
                </button>
                <button
                  onClick={() => handleDelete(p.id!)}
                  className="btn-ghost text-xs text-red-400"
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
