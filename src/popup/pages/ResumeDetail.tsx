/**
 * ResumeDetail — Full AI analysis report rendered as Markdown.
 * Includes back navigation and file metadata display.
 */
import { useState, useEffect } from 'react';
import type { Resume } from '../../shared/types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function ResumeDetail({ id, onBack }: { id: number; onBack: () => void }) {
  const [resume, setResume] = useState<Resume | null>(null);

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_RESUME', id }, (res) => {
      if (res?.type === 'RESUME_DETAIL') setResume(res.resume);
    });
  }, [id]);

  if (!resume) {
    return <div className="p-4 text-center text-slate-500 text-sm">加载中...</div>;
  }

  return (
    <div className="p-4 space-y-3">
      <button
        onClick={onBack}
        className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200"
      >
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M19 12H5M12 19l-7-7 7 7" />
        </svg>
        返回
      </button>

      <div>
        <h2 className="text-base font-bold text-slate-200">{resume.name}</h2>
        <p className="text-xs text-slate-500 mt-1">
          {resume.original_filename} · {resume.file_type?.toUpperCase()} ·{' '}
          {new Date(resume.created_at).toLocaleDateString('zh-CN')}
        </p>
      </div>

      {resume.analysis_text ? (
        <div
          className="prose prose-invert prose-sm max-w-none text-slate-300 leading-relaxed
          prose-headings:text-slate-200 prose-headings:font-semibold
          prose-table:border-collapse prose-th:border prose-th:border-slate-600 prose-th:px-3 prose-th:py-1
          prose-td:border prose-td:border-slate-700 prose-td:px-3 prose-td:py-1
          prose-strong:text-indigo-300 prose-li:marker:text-slate-500"
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{resume.analysis_text}</ReactMarkdown>
        </div>
      ) : (
        <div className="text-center py-8 text-slate-500 text-xs">
          <p>暂无分析结果</p>
          <p className="text-slate-600 mt-1">请在简历列表中点击"分析"按钮</p>
        </div>
      )}
    </div>
  );
}
