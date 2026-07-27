// ============================================================
// ScoreOverlay — Match score panel on BOSS job detail pages
// ============================================================

let overlayEl: HTMLElement | null = null;

export function injectScoreOverlay(onAnalyze: () => void): void {
  // Create floating button
  const btn = document.createElement('div');
  btn.id = 'ajm-analyze-btn';
  btn.style.cssText = `
    position: fixed;
    right: 24px;
    bottom: 120px;
    z-index: 9999;
    background: linear-gradient(135deg, #6366f1, #4f46e5);
    color: white;
    width: 56px;
    height: 56px;
    border-radius: 28px;
    cursor: pointer;
    box-shadow: 0 4px 20px rgba(99,102,241,0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.2s, box-shadow 0.2s;
    border: none;
  `;
  btn.innerHTML = `
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
    </svg>
  `;

  // Create overlay container
  overlayEl = document.createElement('div');
  overlayEl.id = 'ajm-score-overlay';
  overlayEl.style.cssText = `
    position: fixed;
    right: 24px;
    bottom: 190px;
    z-index: 9998;
    width: 280px;
    display: none;
  `;

  btn.addEventListener('click', onAnalyze);
  btn.addEventListener('mouseenter', () => {
    btn.style.transform = 'scale(1.1)';
    btn.style.boxShadow = '0 6px 28px rgba(99,102,241,0.6)';
  });
  btn.addEventListener('mouseleave', () => {
    btn.style.transform = 'scale(1)';
    btn.style.boxShadow = '0 4px 20px rgba(99,102,241,0.4)';
  });

  document.body.appendChild(btn);
  document.body.appendChild(overlayEl);
}

export function removeScoreOverlay(): void {
  document.getElementById('ajm-analyze-btn')?.remove();
  document.getElementById('ajm-score-overlay')?.remove();
  overlayEl = null;
}
