import { useState, useEffect } from 'react';
import type { LLMConfig } from '../../shared/types';
import { LLM_PROVIDERS } from '../../shared/constants';

const DEFAULT_CONFIGS: Record<string, LLMConfig> = {
  deepseek: { provider: 'deepseek', apiKey: '', baseUrl: LLM_PROVIDERS.deepseek.baseUrl, model: LLM_PROVIDERS.deepseek.defaultModel, temperature: 0.3, isActive: false },
  openai: { provider: 'openai', apiKey: '', baseUrl: LLM_PROVIDERS.openai.baseUrl, model: LLM_PROVIDERS.openai.defaultModel, temperature: 0.3, isActive: false },
  zhipu: { provider: 'zhipu', apiKey: '', baseUrl: LLM_PROVIDERS.zhipu.baseUrl, model: LLM_PROVIDERS.zhipu.defaultModel, temperature: 0.3, isActive: false },
};

export default function Settings() {
  const [configs, setConfigs] = useState<Record<string, LLMConfig>>(DEFAULT_CONFIGS);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; error?: string }>>({});
  const [saving, setSaving] = useState(false);
  const [tavilyKey, setTavilyKey] = useState('');

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_LLM_CONFIG' }, (res) => {
      if (res?.type === 'LLM_CONFIG' && res.config) {
        setConfigs(prev => ({ ...prev, [res.config!.provider]: { ...prev[res.config!.provider], ...res.config } }));
      }
    });
    chrome.storage.local.get('tavily_api_key').then(r => {
      if (r.tavily_api_key) setTavilyKey(r.tavily_api_key);
    });
  }, []);

  const updateConfig = (provider: string, updates: Partial<LLMConfig>) => {
    setConfigs(prev => ({ ...prev, [provider]: { ...prev[provider], ...updates } }));
  };

  const handleSave = async (provider: string) => {
    setSaving(true);
    const config = configs[provider];
    chrome.runtime.sendMessage({ type: 'SAVE_LLM_CONFIG', config }, (res) => {
      setSaving(false);
      setTestResults(prev => ({ ...prev, [provider]: { ok: res?.ok ?? false } }));
    });
  };

  const handleTest = async (provider: string) => {
    setTesting(provider);
    const config = configs[provider];
    if (!config.apiKey) {
      setTestResults(prev => ({ ...prev, [provider]: { ok: false, error: '请先填写 API Key' } }));
      setTesting(null);
      return;
    }
    chrome.runtime.sendMessage({ type: 'TEST_LLM', config }, (res) => {
      setTesting(null);
      setTestResults(prev => ({ ...prev, [provider]: { ok: res?.ok ?? false, error: res?.error } }));
    });
  };

  const handleSetActive = async (provider: string) => {
    const config = { ...configs[provider], isActive: true };
    await chrome.runtime.sendMessage({ type: 'SAVE_LLM_CONFIG', config });
    // Deactivate others
    for (const p of Object.keys(configs)) {
      if (p !== provider) {
        await chrome.runtime.sendMessage({ type: 'SAVE_LLM_CONFIG', config: { ...configs[p], isActive: false } });
      }
    }
    setConfigs(prev => {
      const updated = { ...prev };
      for (const p of Object.keys(updated)) {
        updated[p] = { ...updated[p], isActive: p === provider };
      }
      return updated;
    });
  };

  const handleSaveTavily = () => {
    chrome.storage.local.set({ tavily_api_key: tavilyKey });
  };

  return (
    <div className="p-4 space-y-3">
      <h2 className="text-sm font-semibold text-slate-300">模型配置</h2>

      {/* Tavily API Key */}
      <div className="card space-y-2">
        <h3 className="text-xs font-medium text-slate-400">Tavily Search API</h3>
        <input
          type="password"
          className="input-field"
          placeholder="Tavily API Key (用于公司搜索和薪资调研)"
          value={tavilyKey}
          onChange={e => setTavilyKey(e.target.value)}
        />
        <button onClick={handleSaveTavily} className="btn-primary text-xs w-full">保存 Tavily Key</button>
      </div>

      {Object.entries(configs).map(([key, config]) => {
        const provider = LLM_PROVIDERS[key as keyof typeof LLM_PROVIDERS];
        const isExpanded = expanded === key;
        const result = testResults[key];

        return (
          <div key={key} className="card">
            {/* Header */}
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setExpanded(isExpanded ? null : key)}
            >
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${config.isActive ? 'bg-green-400' : 'bg-slate-600'}`} />
                <span className="text-sm font-medium text-slate-200">{provider.name}</span>
                <span className="text-xs text-slate-500">{config.model}</span>
              </div>
              <svg className={`w-4 h-4 text-slate-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6"/></svg>
            </div>

            {isExpanded && (
              <div className="mt-3 space-y-2">
                <input
                  type="password"
                  className="input-field"
                  placeholder="API Key"
                  value={config.apiKey}
                  onChange={e => updateConfig(key, { apiKey: e.target.value })}
                />
                <input
                  className="input-field"
                  placeholder="Base URL"
                  value={config.baseUrl}
                  onChange={e => updateConfig(key, { baseUrl: e.target.value })}
                />
                <select
                  className="input-field"
                  value={config.model}
                  onChange={e => updateConfig(key, { model: e.target.value })}
                >
                  {provider.models.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <div>
                  <label className="text-xs text-slate-400">Temperature: {config.temperature}</label>
                  <input
                    type="range" min="0" max="2" step="0.1"
                    value={config.temperature}
                    onChange={e => updateConfig(key, { temperature: parseFloat(e.target.value) })}
                    className="w-full accent-indigo-500"
                  />
                </div>

                {result && (
                  <div className={`text-xs px-2 py-1 rounded ${result.ok ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                    {result.ok ? '✓ 连接成功' : `✗ ${result.error}`}
                  </div>
                )}

                <div className="flex gap-2">
                  <button onClick={() => handleTest(key)} disabled={testing === key} className="btn-secondary text-xs flex-1">
                    {testing === key ? '测试中...' : '测试连接'}
                  </button>
                  <button onClick={() => handleSave(key)} disabled={saving} className="btn-primary text-xs flex-1">
                    保存
                  </button>
                </div>
                <button onClick={() => handleSetActive(key)} disabled={config.isActive} className="btn-ghost text-xs w-full">
                  {config.isActive ? '✓ 当前使用中' : '启用此模型'}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
