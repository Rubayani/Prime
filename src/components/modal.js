// Reusable Swiss Modal + Toast notifications (XSS-hardened, Dark-mode ready)
import { esc } from '../escape.js?v=15';

export function showToast(message, type = 'success') {
  const root = document.getElementById('toast-root');
  if (!root) return;

  while (root.children.length >= 3) {
    root.firstElementChild.remove();
  }

  const tone = {
    success: '',
    warning: 'toast-warn',
    error: 'toast-error',
  };

  const el = document.createElement('div');
  el.className = `toast ${tone[type] || ''}`;
  el.textContent = String(message || '');
  root.appendChild(el);

  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 220);
  }, 3600);
}

let escHandler = null;

export function openModal({ title, bodyHtml, footerHtml = '', size = 'md', onMount }) {
  const root = document.getElementById('modal-root');
  if (!root) return;

  const widths = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
  };

  root.innerHTML = `
    <div id="modal-backdrop" class="fixed inset-0 z-50 flex items-center justify-center p-4" style="background: var(--backdrop-bg)">
      <div class="bg-surface border border-hairline w-full ${widths[size] || widths.md} max-h-[90vh] flex flex-col overflow-hidden" style="border-radius: var(--radius-xs); border-color: var(--border-strong)" role="dialog" aria-modal="true">
        <div class="flex items-center justify-between px-5 py-3.5 border-b border-hairline bg-canvas">
          <h3 class="text-sm font-bold text-ink">${esc(title)}</h3>
          <button type="button" data-modal-close class="icon-btn" aria-label="Close">
            <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="p-5 overflow-y-auto flex-1">${bodyHtml}</div>
        ${footerHtml ? `<div class="px-5 py-3 border-t border-hairline bg-canvas flex items-center justify-end gap-2">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;

  const backdrop = document.getElementById('modal-backdrop');
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop || e.target.closest('[data-modal-close]')) {
      closeModal();
    }
  });

  if (escHandler) document.removeEventListener('keydown', escHandler);
  escHandler = (e) => {
    if (e.key === 'Escape') closeModal();
  };
  document.addEventListener('keydown', escHandler);

  if (typeof onMount === 'function') {
    onMount(backdrop);
  }
}

export function closeModal() {
  if (escHandler) {
    document.removeEventListener('keydown', escHandler);
    escHandler = null;
  }
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}
