import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Dashboard from './Dashboard';

describe('Dashboard', () => {
  const mockNavigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    (globalThis as any).chrome.runtime.sendMessage = vi.fn((_msg: any, cb: any) => {
      cb({
        type: 'STATS',
        stats: {
          totalJobs: 50,
          totalMatches: 30,
          valueCount: 12,
          practiceCount: 18,
          appliedCount: 8,
          hrViewed: 3,
          offers: 1,
        },
      });
    });
  });

  it('renders stat cards', async () => {
    render(<Dashboard navigate={mockNavigate} />);
    expect(await screen.findByText('50')).toBeDefined();
    expect(screen.getByText('12')).toBeDefined();
    expect(screen.getByText('8')).toBeDefined();
    expect(screen.getByText('1')).toBeDefined();
  });

  it('renders navigation links', () => {
    render(<Dashboard navigate={mockNavigate} />);
    expect(screen.getByText('简历管理')).toBeDefined();
    expect(screen.getByText('匹配结果')).toBeDefined();
  });

  it('navigates on click', () => {
    render(<Dashboard navigate={mockNavigate} />);
    fireEvent.click(screen.getByText('简历管理').closest('button')!);
    expect(mockNavigate).toHaveBeenCalledWith({ key: 'resumes' });

    fireEvent.click(screen.getByText('匹配结果').closest('button')!);
    expect(mockNavigate).toHaveBeenCalledWith({ key: 'matches' });
  });
});
