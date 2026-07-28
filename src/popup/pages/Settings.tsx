/**
 * Settings — LLM provider configuration.
 * Fully custom: user enters provider name, base URL, model, and API key.
 * Any OpenAI-compatible API is supported.
 */
import { useState, useEffect } from 'react';
import type { LLMConfig } from '../../shared/types';
import { DEFAULT_BASE_URL } from '../../shared/constants';

function emptyConfig(): LLMConfig {
  return {
    provider: '',
    apiKey: '',
    baseUrl: '',
    model: '',
    temperature: 0.3,
    isActive: false,
  };
}

export default function Settings() {
  const [config, setConfig] = useState<LLMConfig>(emptyConfig());
  const [savedConfig, setSavedConfig] = useState<LLMConfig | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; error?: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_LLM_CONFIG' }, (res) => {
      if (res?.type === 'LLM_CONFIG' && res.config) {
        setConfig(res.config);
        setSavedConfig(res.config);
      }
    });
  }, []);

  const handleSave = async () => {
    if (!config.provider.trim()) {
      setTestResult({ ok: false, error: '请输入提供商名称' });
      return;
    }
    if (!config.baseUrl.trim()) {
      setTestResult({ ok: false, error: '请输入 Base URL' });
      return;
    }
    if (!config.model.trim()) {
      setTestResult({ ok: false, error: '请输入模型名称' });
      return;
    }
    if (!config.apiKey.trim()) {
      setTestResult({ ok: false, error: '请输入 API Key' });
      return;
    }

    setSaving(true);
    const toSave = { ...config, isActive: true };
    chrome.runtime.sendMessage({ type: 'SAVE_LLM_CONFIG', config: toSave }, (res) => {
      setSaving(false);
      if (res?.ok !== false) {
        setSavedConfig(toSave);
        setTestResult({ ok: true });
      } else {
        setTestResult({ ok: false, error: '保存失败' });
      }
    });
  };

  const handleTest = async () => {
    if (!config.apiKey.trim()) {
      setTestResult({ ok: false, error: '请先填写 API Key' });
      return;
    }
    if (!config.baseUrl.trim()) {
      setTestResult({ ok: false, error: '请先填写 Base URL' });
      return;
    }

    setTesting(true);
    setTestResult(null);
    chrome.runtime.sendMessage({ type: 'TEST_LLM', config }, (res) => {
      setTesting(false);
      setTestResult({ ok: res?.ok ?? false, error: res?.error });
    });
  };

  const isConfigured = savedConfig && savedConfig.apiKey && savedConfig.isActive;

  return (
    <div className="p-4 space-y-3">
      <h2 className="text-sm font-semibold text-slate-300">模型配置</h2>

      {isConfigured && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-green-500/10 border border-green-500/20 text-xs text-green-400">
          <div className="w-2 h-2 rounded-full bg-green-400" />
          当前使用: {savedConfig!.provider} / {savedConfig!.model}
        </div>
      )}

      <div className="card space-y-3">
        {/* Provider name */}
        <div>
          <label className="text-xs text-slate-400 block mb-1">提供商名称</label>
          <input
            className="input-field"
            placeholder="自定义名称，如 DeepSeek、OpenAI、我的私有模型"
            value={config.provider}
            onChange={(e) => setConfig((p) => ({ ...p, provider: e.target.value }))}
          />
        </div>

        {/* Base URL */}
        <div>
          <label className="text-xs text-slate-400 block mb-1">Base URL (OpenAI 兼容接口)</label>
          <input
            className="input-field"
            placeholder={DEFAULT_BASE_URL}
            value={config.baseUrl}
            onChange={(e) => setConfig((p) => ({ ...p, baseUrl: e.target.value }))}
          />
          <p className="text-xs text-slate-600 mt-0.5">
            支持任何 OpenAI 兼容接口，Chat Completions 端点
          </p>
        </div>

        {/* Model name */}
        <div>
          <label className="text-xs text-slate-400 block mb-1">模型名称</label>
          <input
            className="input-field"
            placeholder="如 gpt-4o、deepseek-chat、glm-4-flash"
            value={config.model}
            onChange={(e) => setConfig((p) => ({ ...p, model: e.target.value }))}
          />
          <p className="text-xs text-slate-600 mt-0.5">将原样填入 API 请求的 model 字段</p>
        </div>

        {/* API Key */}
        <div>
          <label className="text-xs text-slate-400 block mb-1">API Key</label>
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              className="input-field pr-16"
              placeholder="sk-..."
              value={config.apiKey}
              onChange={(e) => setConfig((p) => ({ ...p, apiKey: e.target.value }))}
            />
            <button
              onClick={() => setShowKey(!showKey)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-slate-300"
            >
              {showKey ? '隐藏' : '显示'}
            </button>
          </div>
        </div>

        {/* Temperature */}
        <div>
          <label className="text-xs text-slate-400 block mb-1">
            Temperature: {config.temperature}
          </label>
          <input
            type="range"
            min="0"
            max="2"
            step="0.1"
            value={config.temperature}
            onChange={(e) => setConfig((p) => ({ ...p, temperature: parseFloat(e.target.value) }))}
            className="w-full accent-indigo-500"
          />
        </div>

        {/* Test result */}
        {testResult && (
          <div
            className={`text-xs px-3 py-2 rounded-lg ${
              testResult.ok
                ? 'bg-green-500/10 border border-green-500/20 text-green-400'
                : 'bg-red-500/10 border border-red-500/20 text-red-400'
            }`}
          >
            {testResult.ok ? '✓ 连接成功' : `✗ 连接失败: ${testResult.error}`}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <button onClick={handleTest} disabled={testing} className="btn-secondary text-xs flex-1">
            {testing ? '测试中...' : '测试连接'}
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-primary text-xs flex-1">
            {saving ? '保存中...' : '保存并启用'}
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          支持所有兼容 OpenAI Chat Completions API 的大模型服务。只需填写正确的 Base URL、模型名称和
          API Key 即可。测试连接时会发送一条最小请求验证配置是否正确，调不通时会显示具体错误信息。
        </p>
      </div>
    </div>
  );
}
