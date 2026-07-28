// ============================================================
// AI Job Matcher — Utility Functions
// ============================================================

import { SALARY_REGEX, SALARY_MONTHS_REGEX } from './constants';

// ---- Class Name Merging ----

export function cn(...inputs: (string | undefined | null | false)[]): string {
  return inputs.filter(Boolean).join(' ');
}

// ---- Salary Formatting ----

export function parseSalary(text?: string): { min?: number; max?: number; months?: number } {
  if (!text) return {};
  const match = text.match(SALARY_REGEX);
  if (!match) return {};
  const monthsMatch = text.match(SALARY_MONTHS_REGEX);
  return {
    min: parseInt(match[1]) * 1000,
    max: parseInt(match[2]) * 1000,
    months: monthsMatch ? parseInt(monthsMatch[1]) : undefined,
  };
}

export function formatSalary(min?: number, max?: number, months?: number): string {
  if (!min && !max) return '薪资面议';
  const mk = (n?: number) => (n ? `${Math.round(n / 1000)}K` : '?');
  let s = `${mk(min)}-${mk(max)}`;
  if (months && months !== 12) s += `·${months}薪`;
  return s;
}

// ---- Time Formatting ----

export function timeAgo(timestamp?: number): string {
  if (!timestamp) return '';
  const diff = Date.now() - timestamp;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return '刚刚';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}天前`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}个月前`;
  return `${Math.floor(months / 12)}年前`;
}

// ---- Match Level Helpers ----

export function getMatchLevelLabel(score: number, tier: string): string {
  if (tier === 'practice') return '练手';
  if (score >= 80) return '强烈推荐';
  if (score >= 65) return '推荐投递';
  return '可尝试';
}

export function getMatchLevelColor(score: number, tier: string): string {
  if (tier === 'practice') return 'text-blue-400';
  if (score >= 80) return 'text-green-400';
  if (score >= 65) return 'text-purple-400';
  return 'text-cyan-400';
}

export function getScoreBarColor(score: number): string {
  if (score >= 80) return 'bg-green-500';
  if (score >= 65) return 'bg-purple-500';
  if (score >= 50) return 'bg-cyan-500';
  return 'bg-orange-500';
}

// ---- Template String Filling ----

export function fillTemplate(template: string, vars: Record<string, unknown>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => {
    const val = vars[key];
    if (val === undefined || val === null) return `{${key}}`;
    if (Array.isArray(val)) return val.join(', ');
    return String(val);
  });
}

// ---- ID Generation ----

export function generateId(): string {
  return `call_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

// ---- Truncation ----

export function truncate(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen) + '...';
}
