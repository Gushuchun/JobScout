// ============================================================
// BatchBar — Floating batch analyze button on BOSS search pages
// ============================================================

let batchBarEl: HTMLElement | null = null;

export function injectBatchButton(onClick: () => void): void {
  // Remove existing
  removeBatchButton();

  batchBarEl = document.createElement('div');
  batchBarEl.id = 'ajm-batch-bar';
  batchBarEl.style.cssText = `
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 9999;
    background: linear-gradient(135deg, #6366f1, #4f46e5);
    color: white;
    padding: 12px 24px;
    border-radius: 24px;
    font-size: 14px;
    font-weight: 600;
    font-family: Inter, PingFang SC, sans-serif;
    cursor: pointer;
    box-shadow: 0 4px 20px rgba(99,102,241,0.4);
    display: flex;
    align-items: center;
    gap: 8px;
    transition: transform 0.2s, box-shadow 0.2s;
    border: none;
  `;

  batchBarEl.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="11" cy="11" r="8"/>
      <path d="m21 21-4.3-4.3"/>
    </svg>
    <span>AI 分析本页岗位</span>
  `;

  batchBarEl.addEventListener('click', onClick);
  batchBarEl.addEventListener('mouseenter', () => {
    batchBarEl!.style.transform = 'translateX(-50%) translateY(-2px)';
    batchBarEl!.style.boxShadow = '0 6px 28px rgba(99,102,241,0.6)';
  });
  batchBarEl.addEventListener('mouseleave', () => {
    batchBarEl!.style.transform = 'translateX(-50%)';
    batchBarEl!.style.boxShadow = '0 4px 20px rgba(99,102,241,0.4)';
  });

  document.body.appendChild(batchBarEl);
}

export function removeBatchButton(): void {
  batchBarEl?.remove();
  batchBarEl = null;
}
