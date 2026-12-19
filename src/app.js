import { state, subscribe, getToken, applyDocumentPrefs } from './state.js?v=15';
import { api } from './api.js?v=15';
import { esc } from './escape.js?v=15';
import { renderShell, bindShellEvents } from './components/layout.js?v=15';
import { renderLogin, bindLoginEvents } from './views/login.js?v=15';
import { renderDashboard } from './views/dashboard.js?v=15';
import { renderEmployees, bindEmployeesEvents } from './views/employees.js?v=15';
import { renderDocuments, bindDocumentsEvents } from './views/documents.js?v=15';
import { renderAttendance, bindAttendanceEvents } from './views/attendance.js?v=15';
import { renderLeaves, bindLeavesEvents } from './views/leaves.js?v=15';
import { renderLoans, bindLoansEvents } from './views/loans.js?v=15';
import { renderPayroll, bindPayrollEvents } from './views/payroll.js?v=15';
import { renderSettings, bindSettingsEvents } from './views/settings.js?v=15';

const ROUTES = {
  dashboard: { title: 'nav.dashboard', render: renderDashboard },
  employees: { title: 'nav.employees', render: renderEmployees, bind: bindEmployeesEvents },
  documents: { title: 'nav.documents', render: renderDocuments, bind: bindDocumentsEvents },
  attendance: { title: 'nav.attendance', render: renderAttendance, bind: bindAttendanceEvents },
  leaves: { title: 'nav.leaves', render: renderLeaves, bind: bindLeavesEvents },
  loans: { title: 'nav.loans', render: renderLoans, bind: bindLoansEvents },
  payroll: { title: 'nav.payroll', render: renderPayroll, bind: bindPayrollEvents },
  settings: { title: 'nav.settings', render: renderSettings, bind: bindSettingsEvents },
};

let loadError = null;
let authChecked = false;
let savedNavScrollTop = 0;

function getRoute() {
  const hash = (window.location.hash || '#/dashboard').replace(/^#\/?/, '').split('?')[0];
  return hash || 'dashboard';
}

function renderApp() {
  const root = document.getElementById('app');
  if (!root) return;

  // Always enforce fixed right-anchored sidebar (dir="rtl") + active theme
  applyDocumentPrefs();

  if (loadError) {
    root.innerHTML = `
      <div class="min-h-screen flex items-center justify-center bg-canvas p-6">
        <div class="max-w-md w-full bg-surface border border-hairline rounded-lg p-6 text-center space-y-3">
          <div class="text-base font-semibold text-red-700">${state.lang === 'en' ? 'Connection Error' : 'تعذر الاتصال بالخادم'}</div>
          <p class="text-xs text-ink-muted ltr-num">${esc(loadError)}</p>
          <button id="retry-boot-btn" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">
            ${state.lang === 'en' ? 'Retry' : 'إعادة المحاولة'}
          </button>
        </div>
      </div>
    `;
    document.getElementById('retry-boot-btn')?.addEventListener('click', () => {
      loadError = null;
      boot();
    });
    return;
  }

  if (!authChecked) {
    root.innerHTML = `
      <div class="min-h-screen flex items-center justify-center bg-canvas p-6">
        <div class="text-sm text-ink-muted font-medium">
          ${state.lang === 'en' ? 'Connecting to Prime HR...' : 'جاري الاتصال بنظام برايم HR...'}
        </div>
      </div>
    `;
    return;
  }

  const route = getRoute();

  if (!state.isAuthenticated || route === 'login') {
    root.innerHTML = renderLogin();
    bindLoginEvents();
    return;
  }

  if (!state.data) {
    root.innerHTML = `
      <div class="min-h-screen flex items-center justify-center bg-canvas p-6">
        <div class="text-sm text-ink-muted font-medium">
          ${state.lang === 'en' ? 'Loading Prime HR SQLite database...' : 'جاري تحميل بيانات برايم HR من SQLite...'}
        </div>
      </div>
    `;
    api.bootstrap().catch((err) => {
      if (err.status !== 401) {
        loadError = err.message || 'API unreachable';
        renderApp();
      }
    });
    return;
  }

  const def = ROUTES[route] || ROUTES.dashboard;
  const activeRoute = ROUTES[route] ? route : 'dashboard';

  const prevNavScroll = document.querySelector('.nav-scroll');
  if (prevNavScroll) savedNavScrollTop = prevNavScroll.scrollTop;

  root.innerHTML = renderShell({
    activeRoute,
    titleKey: def.title,
    contentHtml: def.render(),
  });

  const nextNavScroll = document.querySelector('.nav-scroll');
  if (nextNavScroll) nextNavScroll.scrollTop = savedNavScrollTop;

  bindShellEvents();
  if (typeof def.bind === 'function') {
    def.bind(renderApp);
  }
}

async function boot() {
  renderApp();
  try {
    const status = await api.authStatus();
    state.setupRequired = Boolean(status.setup_required);
    authChecked = true;

    if (state.setupRequired) {
      state.isAuthenticated = false;
      window.location.hash = '#/login';
      renderApp();
      return;
    }

    if (getToken()) {
      await api.bootstrap();
    } else {
      state.isAuthenticated = false;
      renderApp();
    }
  } catch (err) {
    if (err.status === 401) {
      authChecked = true;
      state.isAuthenticated = false;
      renderApp();
      return;
    }
    loadError = err.message || 'API unreachable';
    renderApp();
  }
}

window.addEventListener('hashchange', renderApp);
subscribe(renderApp);
boot();
