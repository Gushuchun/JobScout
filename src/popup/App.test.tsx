import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

describe('App (Popup shell)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock message responses for stats
    (globalThis as any).chrome.runtime.sendMessage = vi.fn((_msg: any, cb?: any) => {
      if (cb)
        cb({
          type: 'STATS',
          stats: {
            totalJobs: 0,
            totalMatches: 0,
            valueCount: 0,
            practiceCount: 0,
            appliedCount: 0,
            hrViewed: 0,
            offers: 0,
          },
        });
    });
  });

  it('renders the header', () => {
    render(<App />);
    expect(screen.getByText('AI Job Matcher')).toBeDefined();
  });

  it('renders bottom navigation', () => {
    render(<App />);
    expect(screen.getByText('仪表盘')).toBeDefined();
    expect(screen.getByText('简历')).toBeDefined();
    expect(screen.getByText('匹配')).toBeDefined();
    expect(screen.getByText('投递')).toBeDefined();
    expect(screen.getByText('配置')).toBeDefined();
  });

  it('starts on dashboard', () => {
    render(<App />);
    // Dashboard renders stat cards
    expect(screen.getByText('简历管理')).toBeDefined();
  });

  it('navigates when clicking nav tabs', () => {
    render(<App />);

    fireEvent.click(screen.getByText('简历'));
    // Should now show resume page
    expect(screen.getByText('简历管理')).toBeDefined();

    fireEvent.click(screen.getByText('匹配'));
    expect(screen.getByText('匹配结果')).toBeDefined();

    fireEvent.click(screen.getByText('投递'));
    expect(screen.getByText('投递追踪')).toBeDefined();

    fireEvent.click(screen.getByText('配置'));
    expect(screen.getByText('模型配置')).toBeDefined();
  });
});
