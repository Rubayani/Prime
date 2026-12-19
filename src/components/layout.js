import { state, setLang, toggleTheme, clearSession, can } from '../state.js?v=15';
import { t, bi } from '../i18n.js?v=15';
import { api } from '../api.js?v=15';
import { esc } from '../escape.js?v=15';
import { openModal, closeModal, showToast } from './modal.js?v=15';

const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>',
  employees: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  documents: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  attendance: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  leaves: '<rect x="3" y="4" width="18" height="18" rx="1"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  loans: '<rect x="2" y="5" width="20" height="14" rx="1"/><path d="M2 10h20"/>',
  payroll: '<path d="M4 2h16v20l-4-2-4 2-4-2-4 2V2z"/><path d="M8 7h8M8 11h8M8 15h5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
};

const NAV_GROUPS = [
  { label: 'nav.group.main', items: [{ id: 'dashboard', label: 'nav.dashboard', module: null }] },
  {
    label: 'nav.group.hr',
    items: [
      { id: 'employees', label: 'nav.employees', module: 'hr_employees' },
      { id: 'documents', label: 'nav.documents', module: 'hr_docs' },
      { id: 'attendance', label: 'nav.attendance', module: 'hr_attendance' },
      { id: 'leaves', label: 'nav.leaves', module: 'hr_leaves' },
    ],
  },
  {
    label: 'nav.group.payroll',
    items: [
      { id: 'loans', label: 'nav.loans', module: 'hr_loans' },
      { id: 'payroll', label: 'nav.payroll', module: 'hr_payroll' },
    ],
  },
  { label: 'nav.group.system', items: [{ id: 'settings', label: 'nav.settings', module: 'admin_settings' }] },
];

function getRiyadhToday() {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

export function renderShell({ activeRoute, titleKey, contentHtml }) {
  const data = state.data || {};
  const activeEmpCount = (data.employees || []).filter((e) => e.status === 'active').length;
  const activeLoansCount = (data.loans || []).filter((l) => l.status === 'active').length;
  const currentRun =
    (data.payroll_runs || []).find((r) => r.period_month === state.selectedPayrollMonth) ||
    (data.payroll_runs || [])[0];
  const bio = data.biotime_status || {};
  const bioHealthy = Boolean(bio.configured && !bio.last_error);
  const lastSyncTime = bio.last_sync ? String(bio.last_sync).slice(11, 16) || String(bio.last_sync) : '—';
  const totalPunches = Number(bio.total_punches || 0).toLocaleString('en-US');

  const navHtml = NAV_GROUPS.map((group) => {
    const items = group.items
      .filter((item) => !item.module || can(item.module, 'can_view'))
      .map((item) => {
        const active = activeRoute === item.id;
        let metaHtml = '';
        if (item.id === 'employees' && activeEmpCount) {
          metaHtml = `<span class="nav-count mono">${activeEmpCount}</span>`;
        } else if (item.id === 'attendance') {
          metaHtml = `<span class="nav-dot" title="${esc(t('bio.live'))}" aria-hidden="true"></span>`;
        } else if (item.id === 'payroll' && currentRun) {
          const tagCls = currentRun.status === 'draft' ? 'nav-tag-warn' : 'nav-tag-ok';
          metaHtml = `<span class="nav-tag ${tagCls}">${esc(t('common.' + currentRun.status))}</span>`;
        } else if (item.id === 'loans' && activeLoansCount) {
          metaHtml = `<span class="nav-count mono">${activeLoansCount}</span>`;
        }

        return `
          <a href="#/${item.id}" class="nav-item ${active ? 'active' : ''}" ${active ? 'aria-current="page"' : ''}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${ICONS[item.id]}</svg>
            <span class="truncate">${esc(t(item.label))}</span>
            ${metaHtml}
          </a>
        `;
      })
      .join('');

    if (!items) return '';
    return `
      <div class="nav-group">
        <div class="nav-group-label">${esc(t(group.label))}</div>
        <div class="nav-list">${items}</div>
      </div>
    `;
  }).join('');

  const user = state.user || { full_name_ar: '', full_name_en: '', role_key: state.role };
  const roleDisplay = t('role.' + state.role) === 'role.' + state.role ? esc(state.role) : t('role.' + state.role);
  const canSyncBio = can('hr_attendance', 'can_create');
  const isDark = state.theme === 'dark';
  const themeLabel = t(isDark ? 'theme.light' : 'theme.dark');

  return `
    <div class="app-shell">
      <div id="sidebar-overlay" class="nav-backdrop" ${state.sidebarOpen ? '' : 'hidden'}></div>

      <aside id="app-sidebar" class="sidebar ${state.sidebarOpen ? 'open' : ''}" aria-label="${esc(t('nav.group.main'))}">
        <div class="brand-lockup">
          <img src="./icon.jpeg" alt="Prime logo" width="30" height="30" class="brand-logo" />
          <div class="brand-text">
            <span class="brand-name">${esc(t('app.name'))}</span>
            <span class="brand-branch">${esc(t('app.subtitle'))}</span>
          </div>
          <button type="button" id="close-sidebar-btn" class="icon-btn mobile-only" aria-label="${esc(t('common.close'))}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>

        <nav class="nav-scroll">${navHtml}</nav>

        <div class="sidebar-footer">
          <div class="sync-card">
            <div class="sync-row">
              <span class="sync-indicator">
                <span class="status-led ${bioHealthy ? 'ok' : 'warn'}" aria-hidden="true"></span>
                <span>${esc(t('bio.label'))}</span>
              </span>
              <span class="mono sync-time">${esc(lastSyncTime)}</span>
            </div>
            <div class="sync-meta">
              <span class="ltr-num">${totalPunches}</span> ${esc(t('att.punches'))}
            </div>
          </div>

          <div class="operator-bar">
            <div class="operator-info">
              <span class="operator-name">${bi(user.full_name_ar, user.full_name_en)}</span>
              <span class="operator-role">${esc(roleDisplay)}</span>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" id="change-pw-btn" class="icon-btn-ghost" title="${esc(t('auth.change_pw'))}" aria-label="${esc(t('auth.change_pw'))}">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 7a2 2 0 0 1 2 2m4 0a6 6 0 0 1-7.743 5.743L11 17H9v2H7v2H4a1 1 0 0 1-1-1v-2.586a1 1 0 0 1 .293-.707l5.964-5.964A6 6 0 1 1 21 9z"/></svg>
              </button>
              <button type="button" id="logout-btn" class="icon-btn-ghost" title="${esc(t('nav.logout'))}" aria-label="${esc(t('nav.logout'))}">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v1"/></svg>
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div class="main-col">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" id="open-sidebar-btn" class="icon-btn mobile-only" aria-label="Menu">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
            </button>
            <h1 class="view-title">${esc(t(titleKey))}</h1>
            <span class="topbar-divider" aria-hidden="true"></span>
            <span class="topbar-date ltr-num">${esc(getRiyadhToday())} · AST</span>
          </div>

          <div class="topbar-right">
            ${
              canSyncBio
                ? `<button type="button" id="topbar-sync-btn" class="btn btn-primary" aria-label="${esc(t('bio.sync_short'))}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
                    <span>${esc(t('bio.sync_short'))}</span>
                  </button>`
                : ''
            }

            <button type="button" data-theme-toggle class="icon-btn" aria-label="${esc(themeLabel)}" title="${esc(themeLabel)}" aria-pressed="${String(isDark)}">
              <svg class="theme-icon-moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
              <svg class="theme-icon-sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
            </button>

            <div class="lang-switch" role="group" aria-label="Language">
              <button type="button" data-lang="ar" class="lang-btn ${state.lang === 'ar' ? 'active' : ''}" aria-pressed="${String(state.lang === 'ar')}">AR</button>
              <button type="button" data-lang="en" class="lang-btn ${state.lang === 'en' ? 'active' : ''}" aria-pressed="${String(state.lang === 'en')}">EN</button>
            </div>
          </div>
        </header>

        <main class="content">
          ${contentHtml}
        </main>
      </div>
    </div>
  `;
}

export function bindShellEvents() {
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleTheme();
      const label = t(state.theme === 'dark' ? 'theme.light' : 'theme.dark');
      btn.setAttribute('aria-label', label);
      btn.title = label;
    });
  });

  const topbarSyncBtn = document.getElementById('topbar-sync-btn');
  if (topbarSyncBtn) {
    topbarSyncBtn.addEventListener('click', async () => {
      topbarSyncBtn.disabled = true;
      const span = topbarSyncBtn.querySelector('span');
      if (span) span.textContent = t('att.syncing');
      try {
        const res = await api.syncBioTimeNow(0);
        showToast(`${t('att.synced_toast')} (+${res.inserted || 0})`);
      } catch (err) {
        showToast(err.message, 'error');
        topbarSyncBtn.disabled = false;
        if (span) span.textContent = t('bio.sync_short');
      }
    });
  }

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      clearSession();
      window.location.hash = '#/login';
    });
  }

  const changePwBtn = document.getElementById('change-pw-btn');
  if (changePwBtn) {
    changePwBtn.addEventListener('click', () => {
      openModal({
        title: t('auth.change_pw'),
        size: 'sm',
        bodyHtml: `
          <form id="change-pw-form" class="space-y-3.5 text-sm">
            <div>
              <label class="block text-xs font-medium mb-1">${t('auth.current_pw')}</label>
              <input name="current_password" type="password" required autocomplete="current-password" class="w-full px-3 py-2 border border-hairline rounded-xs" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('auth.new_pw')}</label>
              <input name="new_password" type="password" required minlength="4" autocomplete="new-password" class="w-full px-3 py-2 border border-hairline rounded-xs" />
            </div>
            <div id="pw-form-err" class="text-xs text-red-700 hidden"></div>
          </form>
        `,
        footerHtml: `
          <button type="button" data-modal-close class="btn btn-quiet">${t('common.cancel')}</button>
          <button type="submit" form="change-pw-form" class="btn btn-primary">${t('common.save')}</button>
        `,
        onMount(backdrop) {
          const form = backdrop.querySelector('#change-pw-form');
          const errEl = backdrop.querySelector('#pw-form-err');
          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = Object.fromEntries(new FormData(form).entries());
            try {
              await api.changePassword(fd.current_password, fd.new_password);
              closeModal();
              showToast(t('auth.pw_changed'));
            } catch (err) {
              errEl.textContent = err.message;
              errEl.classList.remove('hidden');
            }
          });
        },
      });
    });
  }

  const openBtn = document.getElementById('open-sidebar-btn');
  const closeBtn = document.getElementById('close-sidebar-btn');
  const overlay = document.getElementById('sidebar-overlay');
  const toggleSidebar = (open) => {
    state.sidebarOpen = open;
    const aside = document.getElementById('app-sidebar');
    if (aside) aside.classList.toggle('open', open);
    if (overlay) overlay.hidden = !open;
  };
  if (openBtn) openBtn.addEventListener('click', () => toggleSidebar(true));
  if (closeBtn) closeBtn.addEventListener('click', () => toggleSidebar(false));
  if (overlay) overlay.addEventListener('click', () => toggleSidebar(false));
  document.querySelectorAll('#app-sidebar .nav-item').forEach((link) => {
    link.addEventListener('click', () => {
      if (state.sidebarOpen) toggleSidebar(false);
    });
  });
}
