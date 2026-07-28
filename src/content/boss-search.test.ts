import { describe, it, expect, vi } from 'vitest';
import { extractJobCards } from './boss-search';

// BOSS uses SPA, so we test DOM extraction with fixtures
describe('boss-search DOM extraction', () => {
  it('returns empty array when no job cards present', () => {
    document.body.innerHTML = '<div><p>No jobs here</p></div>';
    const jobs = extractJobCards();
    expect(jobs).toEqual([]);
  });

  it('extracts jobs from standard BOSS card markup', () => {
    document.body.innerHTML = `
      <div class="search-job-result">
        <ul>
          <li data-jobid="job123" data-itemid="item456">
            <span class="job-name"><span>Go 后端开发工程师</span></span>
            <span class="salary">20K-40K</span>
            <h3 class="company-name"><a href="/company/abc.html">某科技有限公司</a></h3>
            <div class="job-info">
              <span>深圳·南山区</span>
              <span>3-5年</span>
              <span>本科</span>
            </div>
            <ul class="tag-list">
              <li class="tag-item">Go</li>
              <li class="tag-item">Kubernetes</li>
            </ul>
            <div class="info-desc">
              <span class="tag">五险一金</span>
              <span class="tag">年终奖</span>
            </div>
            <div class="info-public">
              <span class="name">HR-李女士</span>
              <span class="title">HRBP</span>
            </div>
            <a href="/job_detail/123.html">查看</a>
          </li>
        </ul>
      </div>
    `;

    const jobs = extractJobCards();
    expect(jobs.length).toBe(1);

    const job = jobs[0];
    expect(job.platform).toBe('boss');
    expect(job.job_id_on_platform).toBe('job123');
    expect(job.job_title).toBe('Go 后端开发工程师');
    expect(job.company_name).toBe('某科技有限公司');
    expect(job.salary_min).toBe(20000);
    expect(job.salary_max).toBe(40000);
    expect(job.city).toBe('深圳·南山区');
    expect(job.experience_required).toContain('3-5年');
    expect(job.tags).toContain('Go');
    expect(job.tags).toContain('Kubernetes');
    expect(job.benefits).toContain('五险一金');
    expect(job.benefits).toContain('年终奖');
    expect(job.hr_name).toBe('HR-李女士');
    expect(job.hr_title).toBe('HRBP');
  });

  it('handles multiple job cards', () => {
    document.body.innerHTML = `
      <div class="search-job-result">
        <ul>
          <li data-jobid="j1"><span class="job-name"><span>DevOps</span></span><span class="salary">30K-50K</span><h3 class="company-name"><a href="/c/a">Company A</a></h3><div class="job-info"><span>北京</span><span>5年</span></div></li>
          <li data-jobid="j2"><span class="job-name"><span>Frontend</span></span><span class="salary">25K-45K</span><h3 class="company-name"><a href="/c/b">Company B</a></h3><div class="job-info"><span>上海</span><span>3年</span></div></li>
          <li data-jobid="j3"><span class="job-name"><span>QA</span></span><span class="salary">18K-28K</span><h3 class="company-name"><a href="/c/c">Company C</a></h3><div class="job-info"><span>深圳</span><span>2年</span></div></li>
        </ul>
      </div>
    `;

    const jobs = extractJobCards();
    expect(jobs.length).toBe(3);
    expect(jobs.map((j) => j.job_title)).toEqual(['DevOps', 'Frontend', 'QA']);
  });
});
