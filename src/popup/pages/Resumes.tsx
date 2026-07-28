/**
 * Resumes — Upload, list, delete, and trigger AI analysis of resumes.
 * Supports PDF/DOCX/TXT files with real-time SSE streaming analysis display.
 */
import { useState, useEffect, useRef } from 'react';
import type { Resume, AnalysisChunk } from '../../shared/types';
import { formatSalary } from '../../shared/utils';

export default function Resumes({ navigate }: { navigate: (p: any) => void }) {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState<number | null>(null);
  const [streamText, setStreamText] = useState('');
  const [reasoningText, setReasoningText] = useState('');
  const [showReasoning, setShowReasoning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadResumes();
  }, []);

  const loadResumes = () => {
    chrome.runtime.sendMessage({ type: 'GET_RESUMES' }, (res) => {
      if (res?.type === 'RESUMES_LIST') setResumes(res.resumes);
    });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);

    const reader = new FileReader();
    reader.onload = async () => {
      const fileType = file.name.endsWith('.pdf')
        ? 'pdf'
        : file.name.endsWith('.docx')
          ? 'docx'
          : 'txt';
      chrome.runtime.sendMessage(
        {
          type: 'UPLOAD_RESUME',
          name: file.name.replace(/\.[^.]+$/, ''),
          fileData: reader.result as ArrayBuffer,
          fileName: file.name,
          fileType,
        },
        (res) => {
          setUploading(false);
          if (res?.type === 'RESUME_DETAIL') {
            loadResumes();
            startAnalysis(res.resume.id!);
          }
        },
      );
    };
    reader.readAsArrayBuffer(file);
  };

  const startAnalysis = (resumeId: number) => {
    setAnalyzing(resumeId);
    setStreamText('');
    setReasoningText('');

    const port = chrome.runtime.connect({ name: 'analysis-stream' });
    port.postMessage({ type: 'START_ANALYSIS', resumeId });
    port.onMessage.addListener((msg) => {
      if (msg.type === 'ANALYSIS_STREAM') {
        const chunk = msg.chunk as AnalysisChunk;
        if (chunk.type === 'token') setStreamText((prev) => prev + (chunk.content || ''));
        if (chunk.type === 'reasoning') setReasoningText((prev) => prev + (chunk.content || ''));
        if (chunk.type === 'tool')
          setReasoningText((prev) => prev + `\n[使用工具: ${chunk.toolName}]\n`);
      }
      if (msg.type === 'ANALYSIS_COMPLETE') {
        setAnalyzing(null);
        port.disconnect();
        loadResumes();
      }
      if (msg.type === 'ERROR') {
        setAnalyzing(null);
        port.disconnect();
        alert(msg.detail);
      }
    });
  };

  const handleDelete = (id: number) => {
    if (!confirm('确定删除这份简历？')) return;
    chrome.runtime.sendMessage({ type: 'DELETE_RESUME', id }, () => loadResumes());
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-300">简历管理</h2>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.doc,.txt"
          onChange={handleUpload}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="btn-primary text-xs"
        >
          {uploading ? '上传中...' : '上传简历'}
        </button>
      </div>

      {/* Analysis streaming display */}
      {analyzing !== null && (
        <div className="card border-indigo-500/30 bg-indigo-500/5">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-3 rounded-full bg-indigo-500 animate-pulse" />
            <span className="text-xs text-indigo-400 font-medium">AI 分析中...</span>
          </div>
          {reasoningText && (
            <details open={showReasoning} className="mb-2">
              <summary
                className="text-xs text-amber-400 cursor-pointer"
                onClick={() => setShowReasoning(!showReasoning)}
              >
                AI 思考过程 {showReasoning ? '▲' : '▼'}
              </summary>
              <pre className="text-xs text-amber-300/70 mt-1 whitespace-pre-wrap max-h-24 overflow-y-auto">
                {reasoningText}
              </pre>
            </details>
          )}
          <div className="text-xs text-slate-300 whitespace-pre-wrap max-h-40 overflow-y-auto leading-relaxed">
            {streamText || '等待 AI 响应...'}
          </div>
        </div>
      )}

      {/* Resume list */}
      {resumes.length === 0 ? (
        <div className="text-center py-8 text-slate-500 text-xs">
          <svg
            className="w-10 h-10 mx-auto mb-2 text-slate-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p>还没有简历</p>
          <p className="text-slate-600">上传 PDF/DOCX/TXT 文件</p>
        </div>
      ) : (
        resumes.map((r) => (
          <div key={r.id} className="card flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-200 truncate">{r.name}</span>
                <span className="text-xs px-1.5 py-0.5 rounded bg-slate-700 text-slate-400">
                  {r.file_type?.toUpperCase()}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {r.analysis_text ? `${r.analysis_text.length} 字报告 · ` : ''}
                {new Date(r.created_at).toLocaleDateString('zh-CN')}
              </div>
              {r.analysis_text && (
                <div className="text-xs text-slate-400 mt-1 line-clamp-2">
                  {r.analysis_text.slice(0, 100)}...
                </div>
              )}
            </div>
            <div className="flex gap-1">
              {r.analysis_text && (
                <button
                  onClick={() => navigate({ key: 'resume-detail', id: r.id })}
                  className="btn-ghost text-xs"
                >
                  查看
                </button>
              )}
              {!r.analysis_text && (
                <button
                  onClick={() => startAnalysis(r.id!)}
                  disabled={analyzing === r.id}
                  className="btn-primary text-xs"
                >
                  分析
                </button>
              )}
              <button
                onClick={() => handleDelete(r.id!)}
                className="btn-ghost text-xs text-red-400 hover:text-red-300"
              >
                删除
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
