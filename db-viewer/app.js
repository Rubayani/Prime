(function () {
  'use strict';

  const PREFS_KEY = 'prime_erp_ui_prefs_v2';
  const TOKEN_KEY = 'prime_erp_jwt_v1';
  const API_BASE = window.location.hostname.endsWith('.pages.dev')
    ? 'https://cycling-frame-exceptional-trackbacks.trycloudflare.com/HR/api'
    : window.location.protocol.startsWith('http')
      ? '/HR/api'
      : 'http://100.125.113.31:8080/HR/api';

  function loadPrefs() {
    try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); } catch { return {}; }
  }
  function savePrefs(p) {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch {}
  }
  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
  }
  function setToken(tok) {
    try {
      if (tok) localStorage.setItem(TOKEN_KEY, tok);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {}
  }

  const prefs = loadPrefs();
  const state = {
    lang: prefs.lang === 'en' ? 'en' : 'ar',
    theme: prefs.theme === 'dark' ? 'dark' : 'light',
    token: getToken(),
    tables: [],
    selectedTable: null,
    tableData: null,
    limit: 100,
    offset: 0,
    query: '',
    sidebarOpen: false,
    loading: false,
    authError: '',
    navScrollTop: 0,
    wipeOpen: false,
  };

  const DICT = {
    'app.title': { ar: 'برايم DB', en: 'Prime DB' },
    'app.sub': { ar: 'إدارة قاعدة SQLite (Admin)', en: 'SQLite Admin Manager' },
    'tables.group': { ar: 'جداول قاعدة البيانات', en: 'Database Tables' },
    'back.hr': { ar: 'العودة إلى برايم HR', en: 'Back to Prime HR' },
    'btn.refresh': { ar: 'تحديث', en: 'Refresh' },
    'btn.add_row': { ar: '+ إضافة سجل', en: '+ Add Row' },
    'btn.wipe': { ar: 'تفريغ الجدول', en: 'Wipe Table' },
    'btn.export': { ar: 'تصدير CSV', en: 'Export CSV' },
    'btn.prev': { ar: 'السابق', en: 'Prev' },
    'btn.next': { ar: 'التالي', en: 'Next' },
    'btn.signout': { ar: 'خروج', en: 'Sign out' },
    'btn.save': { ar: 'حفظ التعديلات', en: 'Save Changes' },
    'btn.create': { ar: 'إضافة السجل', en: 'Create Row' },
    'btn.delete': { ar: 'حذف السجل', en: 'Delete Row' },
    'btn.confirm_delete': { ar: 'تأكيد الحذف نهائياً', en: 'Confirm Delete' },
    'btn.cancel': { ar: 'إلغاء', en: 'Cancel' },
    'kpi.table': { ar: 'الجدول المحدد', en: 'Active Table' },
    'kpi.tables': { ar: 'إجمالي الجداول', en: 'Total Tables' },
    'kpi.rows': { ar: 'إجمالي السجلات', en: 'Total DB Rows' },
    'kpi.cols': { ar: 'الأعمدة', en: 'Columns' },
    'search.ph': { ar: 'بحث في صفوف الجدول...', en: 'Search table rows...' },
    'login.title': { ar: 'تسجيل الدخول (Admin) — إدارة قاعدة البيانات', en: 'Admin Sign In — Database Manager' },
    'login.desc': { ar: 'صلاحية مدير النظام (Admin) مطلوبة لعرض وتعديل وحذف البيانات.', en: 'Admin role required to inspect, add, edit, or wipe prime-hr.db.' },
    'login.user': { ar: 'اسم المستخدم', en: 'Username' },
    'login.pass': { ar: 'كلمة المرور', en: 'Password' },
    'login.submit': { ar: 'دخول', en: 'Sign in' },
    'row.edit_title': { ar: 'تعديل / حذف السجل', en: 'Edit / Delete Row' },
    'row.add_title': { ar: 'إضافة سجل جديد', en: 'Add New Row' },
    'wipe.prompt': { ar: 'تحذير: سيتم حذف جميع الصفوف من هذا الجدول نهائياً. اكتب اسم الجدول للتأكيد:', en: 'Warning: This permanently deletes ALL rows in this table. Type table name to confirm:' },
    'wipe.confirm_btn': { ar: 'تفريغ نهائي', en: 'Wipe All Rows' },
    'toast.saved': { ar: 'تم حفظ التعديلات', en: 'Row updated' },
    'toast.created': { ar: 'تمت إضافة السجل', en: 'Row created' },
    'toast.deleted': { ar: 'تم حذف السجل', en: 'Row deleted' },
    'toast.wiped': { ar: 'تم تفريغ الجدول بالكامل', en: 'Table wiped' },
    'empty': { ar: 'لا توجد صفوف مطابقة.', en: 'No matching rows.' },
  };

  function t(k) { return DICT[k]?.[state.lang] || DICT[k]?.ar || k; }
  function esc(v) { return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  function applyPrefs() {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = state.lang;
    document.documentElement.dataset.theme = state.theme;
    savePrefs({ lang: state.lang, theme: state.theme });
  }

  function showToast(msg) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  async function apiFetch(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;
    const res = await fetch(`${API_BASE}${path}`, { ...opts, headers, cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 || res.status === 403) {
      if (opts.auth !== false) {
        state.token = '';
        setToken('');
        state.authError = data.error || 'Admin access required';
      }
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function loadTables() {
    const res = await apiFetch('/admin/db/tables');
    state.tables = res.tables || [];
    if (!state.selectedTable && state.tables.length) {
      state.selectedTable = state.tables[0].name;
    }
  }

  async function loadTableData() {
    if (!state.selectedTable) return;
    state.loading = true;
    render();
    try {
      const qs = new URLSearchParams({
        limit: String(state.limit),
        offset: String(state.offset),
        q: state.query,
      });
      state.tableData = await apiFetch(`/admin/db/table/${encodeURIComponent(state.selectedTable)}?${qs}`);
    } catch (err) {
      showToast(err.message);
    } finally {
      state.loading = false;
      render();
    }
  }

  async function reloadAll() {
    await loadTables();
    await loadTableData();
  }

  async function boot() {
    applyPrefs();
    if (!state.token) {
      render();
      return;
    }
    try {
      await loadTables();
      await loadTableData();
    } catch (err) {
      state.authError = err.message;
      render();
    }
  }

  function openRowDrawer(row, isNew = false) {
    const root = document.getElementById('drawer-root');
    const cols = state.tableData?.columns || [];
    const tableName = state.selectedTable;
    let confirmDelete = false;

    const fieldsHtml = cols
      .map((c) => {
        const val = isNew ? '' : row[c.name];
        const strVal = val === null || val === undefined ? '' : String(val);
        return `
          <div class="form-field">
            <label class="mono" style="font-size:11.5px">
              ${esc(c.name)}
              ${c.pk ? '<span class="pk-tag">PK</span>' : ''}
              <span style="color:var(--ink-muted);font-weight:400">(${esc(c.type || 'TEXT')})</span>
            </label>
            <input name="${esc(c.name)}" value="${esc(strVal)}" placeholder="${isNew && c.pk ? 'Auto / Optional' : 'NULL'}" class="input mono" />
          </div>
        `;
      })
      .join('');

    const passwordField =
      isNew && tableName === 'users'
        ? `<div class="form-field">
             <label class="mono" style="font-size:11.5px">password <span style="color:var(--status-danger)">*</span></label>
             <input name="__password" type="password" required minlength="4" class="input" />
           </div>`
        : '';

    root.innerHTML = `
      <div class="drawer-backdrop" id="drawer-bg"></div>
      <div class="drawer" role="dialog" aria-modal="true">
        <div class="drawer-head">
          <div>
            <div style="font-weight:700;font-size:14px">${esc(t(isNew ? 'row.add_title' : 'row.edit_title'))}</div>
            <div class="mono" style="font-size:11.5px;color:var(--ink-muted)">${esc(tableName)}${!isNew ? ` · rowid #${Number(row._rowid)}` : ''}</div>
          </div>
          <button type="button" class="icon-btn" id="drawer-close" aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>

        <form id="row-edit-form" class="drawer-body">
          ${fieldsHtml}
          ${passwordField}
          <div id="row-form-err" class="err-text" hidden></div>
        </form>

        <div class="drawer-foot">
          <div>
            ${
              !isNew
                ? `<button type="button" class="btn btn-danger" id="row-delete-btn">${esc(t('btn.delete'))}</button>`
                : ''
            }
          </div>
          <div style="display:flex;gap:8px">
            <button type="button" class="btn btn-quiet" id="row-cancel-btn">${esc(t('btn.cancel'))}</button>
            <button type="submit" form="row-edit-form" class="btn btn-primary">${esc(t(isNew ? 'btn.create' : 'btn.save'))}</button>
          </div>
        </div>
      </div>
    `;

    const close = () => { root.innerHTML = ''; };
    document.getElementById('drawer-bg')?.addEventListener('click', close);
    document.getElementById('drawer-close')?.addEventListener('click', close);
    document.getElementById('row-cancel-btn')?.addEventListener('click', close);

    const form = document.getElementById('row-edit-form');
    const errEl = document.getElementById('row-form-err');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.hidden = true;
      const fd = new FormData(form);
      const values = {};
      let password = '';
      for (const [k, v] of fd.entries()) {
        if (k === '__password') { password = String(v); continue; }
        if (isNew && v === '') continue; // let SQLite defaults / autoincrement apply on blank add fields
        values[k] = v;
      }

      try {
        if (isNew) {
          await apiFetch(`/admin/db/table/${encodeURIComponent(tableName)}/row`, {
            method: 'POST',
            body: JSON.stringify(tableName === 'users' ? { values, password } : { values }),
          });
          close();
          showToast(t('toast.created'));
        } else {
          await apiFetch(`/admin/db/table/${encodeURIComponent(tableName)}/row/${Number(row._rowid)}`, {
            method: 'PATCH',
            body: JSON.stringify({ values }),
          });
          close();
          showToast(t('toast.saved'));
        }
        await reloadAll();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      }
    });

    const delBtn = document.getElementById('row-delete-btn');
    delBtn?.addEventListener('click', async () => {
      if (!confirmDelete) {
        confirmDelete = true;
        delBtn.className = 'btn btn-danger-solid';
        delBtn.textContent = t('btn.confirm_delete');
        return;
      }
      try {
        await apiFetch(`/admin/db/table/${encodeURIComponent(tableName)}/row/${Number(row._rowid)}`, {
          method: 'DELETE',
        });
        close();
        showToast(t('toast.deleted'));
        await reloadAll();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      }
    });
  }

  function exportCsv() {
    const td = state.tableData;
    if (!td || !td.rows.length) return;
    const cols = td.columns.map((c) => c.name);
    const escCell = (v) => {
      let s = v === null || v === undefined ? '' : String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [cols.join(','), ...td.rows.map((r) => cols.map((c) => escCell(r[c])).join(','))];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.selectedTable}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderLogin() {
    return `
      <div class="login-wrap">
        <div style="max-width:960px;width:100%;margin:0 auto;display:flex;justify-content:space-between;align-items:center">
          <div style="display:flex;align-items:center;gap:10px">
            <img src="./icon.jpeg" width="32" height="32" class="brand-logo" alt="Prime" />
            <div>
              <div class="brand-name">${esc(t('app.title'))}</div>
              <div class="brand-branch">${esc(t('app.sub'))}</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <button type="button" class="icon-btn" id="theme-btn" aria-label="Theme">
              <svg class="theme-icon-moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
              <svg class="theme-icon-sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
            </button>
            <div class="lang-switch">
              <button type="button" data-lang="ar" class="lang-btn ${state.lang === 'ar' ? 'active' : ''}">AR</button>
              <button type="button" data-lang="en" class="lang-btn ${state.lang === 'en' ? 'active' : ''}">EN</button>
            </div>
          </div>
        </div>

        <form class="login-card" id="db-login-form">
          <div>
            <h1 style="font-family:var(--font-heading);font-size:16px;font-weight:700">${esc(t('login.title'))}</h1>
            <p style="font-size:12px;color:var(--ink-muted);margin-top:4px">${esc(t('login.desc'))}</p>
          </div>
          <div class="form-field">
            <label>${esc(t('login.user'))}</label>
            <input name="username" required class="input ltr-num" autocomplete="username" />
          </div>
          <div class="form-field">
            <label>${esc(t('login.pass'))}</label>
            <input name="password" type="password" required class="input" autocomplete="current-password" />
          </div>
          ${state.authError ? `<div class="err-text">${esc(state.authError)}</div>` : ''}
          <button type="submit" class="btn btn-primary" style="min-height:38px">${esc(t('login.submit'))}</button>
        </form>

        <div style="text-align:center;font-size:11.5px;color:var(--ink-muted)">prime-hr.db · SQLite Admin Manager</div>
      </div>
    `;
  }

  function render() {
    applyPrefs();
    const app = document.getElementById('app');
    if (!state.token) {
      app.innerHTML = renderLogin();
      bindCommonEvents();
      document.getElementById('db-login-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(e.target).entries());
        try {
          const res = await apiFetch('/auth/login', {
            method: 'POST',
            auth: false,
            body: JSON.stringify({ username: fd.username, password: fd.password }),
          });
          if (res.user?.role_key !== 'admin') {
            state.authError = 'Admin role required';
            render();
            return;
          }
          state.token = res.token;
          setToken(res.token);
          state.authError = '';
          await reloadAll();
        } catch (err) {
          state.authError = err.message;
          render();
        }
      });
      return;
    }

    const prevNavScroll = document.querySelector('.nav-scroll');
    if (prevNavScroll) state.navScrollTop = prevNavScroll.scrollTop;

    const totalDbRows = state.tables.reduce((s, tb) => s + Number(tb.row_count || 0), 0);
    const activeMeta = state.tables.find((tb) => tb.name === state.selectedTable);
    const td = state.tableData;
    const cols = td?.columns || activeMeta?.columns || [];
    const rows = td?.rows || [];
    const totalFiltered = td ? td.total : (activeMeta?.row_count || 0);
    const pageStart = totalFiltered ? state.offset + 1 : 0;
    const pageEnd = Math.min(totalFiltered, state.offset + rows.length);
    const canWipe = state.selectedTable && state.selectedTable !== 'users' && state.selectedTable !== 'audit_logs';
    const isImmutable = state.selectedTable === 'audit_logs';

    app.innerHTML = `
      <div class="app-shell">
        <div id="nav-backdrop" class="nav-backdrop" ${state.sidebarOpen ? '' : 'hidden'}></div>

        <aside id="sidebar" class="sidebar ${state.sidebarOpen ? 'open' : ''}">
          <div class="brand-lockup">
            <img src="./icon.jpeg" alt="Prime" width="30" height="30" class="brand-logo" />
            <div class="brand-text">
              <span class="brand-name">${esc(t('app.title'))}</span>
              <span class="brand-branch">${esc(t('app.sub'))}</span>
            </div>
            <button type="button" id="close-nav-btn" class="icon-btn mobile-only" aria-label="Close">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>

          <div class="nav-scroll">
            <div class="nav-group-label">${esc(t('tables.group'))} (${state.tables.length})</div>
            <div class="nav-list">
              ${state.tables
                .map(
                  (tb) => `
                <button type="button" class="nav-item ${tb.name === state.selectedTable ? 'active' : ''}" data-table="${esc(tb.name)}">
                  <span class="nav-table-name">${esc(tb.name)}</span>
                  <span class="nav-count mono">${Number(tb.row_count).toLocaleString('en-US')}</span>
                </button>`
                )
                .join('')}
            </div>
          </div>

          <div class="sidebar-footer">
            <a href="/HR/" class="back-link">
              <span>${esc(t('back.hr'))}</span>
              <span class="mono">→</span>
            </a>
            <button type="button" id="signout-btn" class="btn btn-quiet" style="width:100%">${esc(t('btn.signout'))}</button>
          </div>
        </aside>

        <div class="main-col">
          <header class="topbar">
            <div class="topbar-left">
              <button type="button" id="open-nav-btn" class="icon-btn mobile-only" aria-label="Menu">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
              </button>
              <h1 class="view-title mono">${esc(state.selectedTable || 'prime-hr.db')}</h1>
              <span class="topbar-divider"></span>
              <span class="topbar-date mono">prime-hr.db · Admin</span>
            </div>

            <div class="topbar-right">
              <button type="button" id="refresh-btn" class="btn btn-primary">${esc(t('btn.refresh'))}</button>
              <button type="button" id="theme-btn" class="icon-btn" aria-label="Theme">
                <svg class="theme-icon-moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                <svg class="theme-icon-sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
              </button>
              <div class="lang-switch">
                <button type="button" data-lang="ar" class="lang-btn ${state.lang === 'ar' ? 'active' : ''}">AR</button>
                <button type="button" data-lang="en" class="lang-btn ${state.lang === 'en' ? 'active' : ''}">EN</button>
              </div>
            </div>
          </header>

          <main class="content">
            <section class="metric-band">
              <div class="metric-cell">
                <div class="metric-label">${esc(t('kpi.table'))}</div>
                <div class="metric-value brand mono" style="font-size:18px">${esc(state.selectedTable || '—')}</div>
              </div>
              <div class="metric-cell">
                <div class="metric-label">${esc(t('kpi.tables'))}</div>
                <div class="metric-value num">${state.tables.length}</div>
              </div>
              <div class="metric-cell">
                <div class="metric-label">${esc(t('kpi.rows'))}</div>
                <div class="metric-value num">${totalDbRows.toLocaleString('en-US')}</div>
              </div>
              <div class="metric-cell">
                <div class="metric-label">${esc(t('kpi.cols'))}</div>
                <div class="metric-value num">${cols.length}</div>
              </div>
            </section>

            <div class="toolbar">
              <div class="toolbar-group">
                <input id="db-search" class="input" type="search" value="${esc(state.query)}" placeholder="${esc(t('search.ph'))}" style="min-width:220px" />
                <select id="db-limit" class="select">
                  ${[50, 100, 250].map((n) => `<option value="${n}" ${state.limit === n ? 'selected' : ''}>${n}</option>`).join('')}
                </select>
                <span class="mono" style="font-size:11.5px;color:var(--ink-muted)">${pageStart}–${pageEnd} / ${totalFiltered}</span>
              </div>
              <div class="toolbar-group">
                ${!isImmutable ? `<button type="button" id="add-row-btn" class="btn btn-primary">${esc(t('btn.add_row'))}</button>` : ''}
                <button type="button" id="prev-btn" class="btn btn-quiet" ${state.offset === 0 ? 'disabled' : ''}>${esc(t('btn.prev'))}</button>
                <button type="button" id="next-btn" class="btn btn-quiet" ${state.offset + state.limit >= totalFiltered ? 'disabled' : ''}>${esc(t('btn.next'))}</button>
                <button type="button" id="export-btn" class="btn btn-quiet" ${rows.length ? '' : 'disabled'}>${esc(t('btn.export'))}</button>
                ${canWipe ? `<button type="button" id="wipe-toggle-btn" class="btn btn-danger">${esc(t('btn.wipe'))}</button>` : ''}
              </div>
            </div>

            ${
              state.wipeOpen && canWipe
                ? `<form id="wipe-form" class="confirm-bar">
                    <span style="font-size:12.5px;font-weight:600;color:var(--status-danger)">${esc(t('wipe.prompt'))}</span>
                    <div class="toolbar-group">
                      <input id="wipe-confirm-input" class="input mono" placeholder="${esc(state.selectedTable)}" required />
                      <button type="submit" class="btn btn-danger-solid">${esc(t('wipe.confirm_btn'))}</button>
                      <button type="button" id="wipe-cancel-btn" class="btn btn-quiet">${esc(t('btn.cancel'))}</button>
                    </div>
                  </form>`
                : ''
            }

            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    ${cols.map((c) => `<th>${esc(c.name)}${c.pk ? '<span class="pk-tag">PK</span>' : ''}</th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${
                    rows.length
                      ? rows
                          .map(
                            (r, idx) => `
                        <tr data-row-idx="${idx}">
                          ${cols
                            .map((c) => {
                              const val = r[c.name];
                              return val === null || val === undefined
                                ? '<td><span class="null-val">NULL</span></td>'
                                : `<td class="mono" title="${esc(String(val))}">${esc(String(val))}</td>`;
                            })
                            .join('')}
                        </tr>`
                          )
                          .join('')
                      : `<tr><td colspan="${Math.max(1, cols.length)}" style="text-align:center;padding:32px;color:var(--ink-muted)">${esc(t('empty'))}</td></tr>`
                  }
                </tbody>
              </table>
            </div>
          </main>
        </div>
      </div>
    `;

    bindCommonEvents();
    bindExplorerEvents(rows);
    const nextNavScroll = document.querySelector('.nav-scroll');
    if (nextNavScroll) nextNavScroll.scrollTop = state.navScrollTop;
  }

  function bindCommonEvents() {
    document.getElementById('theme-btn')?.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyPrefs();
    });
    document.querySelectorAll('[data-lang]').forEach((b) =>
      b.addEventListener('click', () => {
        state.lang = b.dataset.lang;
        render();
      })
    );
  }

  let searchTimer = null;
  function bindExplorerEvents(rows) {
    document.querySelectorAll('[data-table]').forEach((b) =>
      b.addEventListener('click', () => {
        state.selectedTable = b.dataset.table;
        state.offset = 0;
        state.query = '';
        state.wipeOpen = false;
        state.sidebarOpen = false;
        loadTableData();
      })
    );

    document.getElementById('refresh-btn')?.addEventListener('click', async () => {
      await reloadAll();
      showToast('Synced');
    });

    document.getElementById('add-row-btn')?.addEventListener('click', () => {
      openRowDrawer({}, true);
    });

    document.getElementById('wipe-toggle-btn')?.addEventListener('click', () => {
      state.wipeOpen = !state.wipeOpen;
      render();
    });

    document.getElementById('wipe-cancel-btn')?.addEventListener('click', () => {
      state.wipeOpen = false;
      render();
    });

    document.getElementById('wipe-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = document.getElementById('wipe-confirm-input')?.value.trim();
      if (val !== state.selectedTable) {
        showToast('Table name does not match');
        return;
      }
      try {
        await apiFetch(`/admin/db/table/${encodeURIComponent(state.selectedTable)}/wipe`, {
          method: 'POST',
          body: JSON.stringify({ confirm_table: val }),
        });
        state.wipeOpen = false;
        state.offset = 0;
        showToast(t('toast.wiped'));
        await reloadAll();
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById('signout-btn')?.addEventListener('click', () => {
      state.token = '';
      setToken('');
      render();
    });

    document.getElementById('db-search')?.addEventListener('input', (e) => {
      state.query = e.target.value;
      state.offset = 0;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => loadTableData(), 250);
    });

    document.getElementById('db-limit')?.addEventListener('change', (e) => {
      state.limit = Number(e.target.value);
      state.offset = 0;
      loadTableData();
    });

    document.getElementById('prev-btn')?.addEventListener('click', () => {
      state.offset = Math.max(0, state.offset - state.limit);
      loadTableData();
    });

    document.getElementById('next-btn')?.addEventListener('click', () => {
      state.offset += state.limit;
      loadTableData();
    });

    document.getElementById('export-btn')?.addEventListener('click', exportCsv);

    document.querySelectorAll('tbody tr[data-row-idx]').forEach((tr) =>
      tr.addEventListener('click', () => openRowDrawer(rows[Number(tr.dataset.rowIdx)], false))
    );

    document.getElementById('open-nav-btn')?.addEventListener('click', () => {
      state.sidebarOpen = true;
      render();
    });
    document.getElementById('close-nav-btn')?.addEventListener('click', () => {
      state.sidebarOpen = false;
      render();
    });
    document.getElementById('nav-backdrop')?.addEventListener('click', () => {
      state.sidebarOpen = false;
      render();
    });
  }

  boot();
})();
