import { describe, it, expect } from 'vitest';
import {
  parseSalary,
  formatSalary,
  timeAgo,
  getMatchLevelLabel,
  getScoreBarColor,
  fillTemplate,
  truncate,
  generateId,
  cn,
} from './utils';

// ---- parseSalary ----

describe('parseSalary', () => {
  it('parses "15K-25K"', () => {
    expect(parseSalary('15K-25K')).toEqual({ min: 15000, max: 25000, months: undefined });
  });

  it('parses "15k-25k" (lowercase)', () => {
    expect(parseSalary('15k-25k')).toEqual({ min: 15000, max: 25000, months: undefined });
  });

  it('parses salary with months "20K-40K·15薪"', () => {
    const result = parseSalary('20K-40K·15薪');
    expect(result.min).toBe(20000);
    expect(result.max).toBe(40000);
    expect(result.months).toBe(15);
  });

  it('returns empty for undefined input', () => {
    expect(parseSalary(undefined)).toEqual({});
  });

  it('returns empty for unparseable string', () => {
    expect(parseSalary('薪资面议')).toEqual({});
  });
});

// ---- formatSalary ----

describe('formatSalary', () => {
  it('formats salary range', () => {
    expect(formatSalary(15000, 25000)).toBe('15K-25K');
  });

  it('includes months when not 12', () => {
    expect(formatSalary(15000, 25000, 15)).toBe('15K-25K·15薪');
  });

  it('handles missing min', () => {
    expect(formatSalary(undefined, 25000)).toBe('?-25K');
  });

  it('returns placeholder for no salary', () => {
    expect(formatSalary()).toBe('薪资面议');
  });
});

// ---- timeAgo ----

describe('timeAgo', () => {
  it('returns empty for undefined', () => {
    expect(timeAgo()).toBe('');
  });

  it('returns "刚刚" for recent timestamps', () => {
    expect(timeAgo(Date.now() - 30000)).toBe('刚刚');
  });

  it('returns minutes ago', () => {
    expect(timeAgo(Date.now() - 5 * 60 * 1000)).toBe('5分钟前');
  });

  it('returns hours ago', () => {
    expect(timeAgo(Date.now() - 3 * 3600 * 1000)).toBe('3小时前');
  });

  it('returns days ago', () => {
    expect(timeAgo(Date.now() - 2 * 86400 * 1000)).toBe('2天前');
  });
});

// ---- getMatchLevelLabel ----

describe('getMatchLevelLabel', () => {
  it('returns 练手 for practice tier regardless of score', () => {
    expect(getMatchLevelLabel(95, 'practice')).toBe('练手');
  });

  it('returns 强烈推荐 for score >= 80', () => {
    expect(getMatchLevelLabel(85, 'value')).toBe('强烈推荐');
  });

  it('returns 推荐投递 for score >= 65', () => {
    expect(getMatchLevelLabel(70, 'value')).toBe('推荐投递');
  });

  it('returns 可尝试 for lower scores', () => {
    expect(getMatchLevelLabel(40, 'value')).toBe('可尝试');
  });
});

// ---- getScoreBarColor ----

describe('getScoreBarColor', () => {
  it('returns green for >= 80', () => {
    expect(getScoreBarColor(85)).toBe('bg-green-500');
  });
  it('returns purple for >= 65', () => {
    expect(getScoreBarColor(70)).toBe('bg-purple-500');
  });
  it('returns cyan for >= 50', () => {
    expect(getScoreBarColor(55)).toBe('bg-cyan-500');
  });
  it('returns orange for < 50', () => {
    expect(getScoreBarColor(30)).toBe('bg-orange-500');
  });
});

// ---- fillTemplate ----

describe('fillTemplate', () => {
  it('fills variables in template', () => {
    const tpl = 'Hello {name}, your score is {score}';
    expect(fillTemplate(tpl, { name: 'Alice', score: 85 })).toBe('Hello Alice, your score is 85');
  });

  it('joins array values with comma', () => {
    const tpl = 'Skills: {skills}';
    expect(fillTemplate(tpl, { skills: ['Go', 'Python'] })).toBe('Skills: Go, Python');
  });

  it('keeps placeholder for missing variables', () => {
    const tpl = 'Hello {name}';
    expect(fillTemplate(tpl, {})).toBe('Hello {name}');
  });

  it('handles null values gracefully', () => {
    const tpl = 'Hello {name}';
    expect(fillTemplate(tpl, { name: null })).toBe('Hello {name}');
  });
});

// ---- truncate ----

describe('truncate', () => {
  it('returns short text unchanged', () => {
    expect(truncate('hello', 10)).toBe('hello');
  });
  it('truncates long text', () => {
    expect(truncate('hello world this is long', 10)).toBe('hello worl...');
  });
});

// ---- generateId ----

describe('generateId', () => {
  it('generates a string id', () => {
    const id = generateId();
    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(10);
  });

  it('generates unique ids', () => {
    const id1 = generateId();
    const id2 = generateId();
    expect(id1).not.toBe(id2);
  });
});

// ---- cn ----

describe('cn', () => {
  it('joins class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });
  it('filters falsy values', () => {
    expect(cn('foo', false, undefined, null, 'bar')).toBe('foo bar');
  });
  it('returns empty string for no args', () => {
    expect(cn()).toBe('');
  });
});
