// Reactive state manager with real JWT session handling & theme persistence

const PREFS_KEY = 'prime_erp_ui_prefs_v2';
const TOKEN_KEY = 'prime_erp_jwt_v1';

function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
  } catch {
    return {};
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

const saved = loadPrefs();

export const state = {
  lang: saved.lang === 'en' ? 'en' : 'ar',
  theme: saved.theme === 'dark' ? 'dark' : 'light',
  isAuthenticated: Boolean(getToken()),
  setupRequired: false,
  role: 'staff',
  user: null,
  permissions: [],
  sidebarOpen: false,
  data: null,
  selectedPayrollMonth: '2026-12',
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function applyDocumentPrefs() {
  // Always keep right-anchored sidebar layout regardless of AR/EN
  document.documentElement.dir = 'rtl';
  document.documentElement.lang = state.lang;
  document.documentElement.dataset.theme = state.theme;
}

export function notify() {
  savePrefs({ lang: state.lang, theme: state.theme });
  applyDocumentPrefs();
  listeners.forEach((fn) => fn(state));
}

export function setLang(lang) {
  state.lang = lang === 'en' ? 'en' : 'ar';
  notify();
}

export function setTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  savePrefs({ lang: state.lang, theme: state.theme });
  applyDocumentPrefs();
  // Re-sync theme button labels/states without tearing down active inputs
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    const isDark = state.theme === 'dark';
    btn.setAttribute('aria-pressed', String(isDark));
  });
}

export function toggleTheme() {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
}

export function setSession({ token, user, permissions }) {
  if (token) setToken(token);
  state.isAuthenticated = true;
  state.setupRequired = false;
  state.user = user;
  state.role = user?.role_key || 'staff';
  state.permissions = permissions || [];
  notify();
}

export function clearSession() {
  setToken('');
  state.isAuthenticated = false;
  state.user = null;
  state.role = 'staff';
  state.permissions = [];
  state.data = null;
  notify();
}

export function can(moduleKey, action = 'can_view') {
  if (state.role === 'admin') return true;
  const list = state.permissions?.length ? state.permissions : state.data?.role_permissions || [];
  const p = list.find((x) => x.role_key === state.role && x.module_key === moduleKey);
  return Boolean(p && p[action]);
}
