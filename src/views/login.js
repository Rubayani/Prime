import { state, setLang, toggleTheme } from '../state.js?v=15';
import { t } from '../i18n.js?v=15';
import { api } from '../api.js?v=15';
import { esc } from '../escape.js?v=15';

export function renderLogin() {
  const isSetup = Boolean(state.setupRequired);
  const isDark = state.theme === 'dark';
  const themeLabel = t(isDark ? 'theme.light' : 'theme.dark');

  return `
    <div class="min-h-screen bg-canvas flex flex-col justify-between p-6">
      <div class="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <img src="./icon.jpeg" alt="Prime logo" width="34" height="34" class="brand-logo" />
          <div>
            <div class="brand-name">${esc(t('app.name'))}</div>
            <div class="brand-branch">${esc(t('app.subtitle'))}</div>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button type="button" data-theme-toggle class="icon-btn" aria-label="${esc(themeLabel)}" title="${esc(themeLabel)}" aria-pressed="${String(isDark)}">
            <svg class="theme-icon-moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            <svg class="theme-icon-sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
          </button>

          <div class="lang-switch" role="group" aria-label="Language">
            <button type="button" data-login-lang="ar" class="lang-btn ${state.lang === 'ar' ? 'active' : ''}">AR</button>
            <button type="button" data-login-lang="en" class="lang-btn ${state.lang === 'en' ? 'active' : ''}">EN</button>
          </div>
        </div>
      </div>

      <div class="max-w-md w-full mx-auto my-10 panel p-7" style="border-top: 2px solid var(--border-strong)">
        <h1 class="text-lg font-bold text-ink mb-1.5" style="font-family: var(--font-heading)">${esc(isSetup ? t('login.setup_title') : t('login.title'))}</h1>
        <p class="text-xs text-ink-muted mb-6">${esc(isSetup ? t('login.setup_desc') : t('login.desc'))}</p>

        ${
          isSetup
            ? `
          <form id="setup-form" class="space-y-4">
            <div>
              <label class="block text-xs font-medium text-ink mb-1.5">${esc(t('login.username'))}</label>
              <input type="text" name="username" value="admin" required minlength="3" maxlength="32" autocomplete="username" class="w-full px-3 py-2 text-sm border rounded-xs ltr-num" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-medium text-ink mb-1.5">الاسم (عربي)</label>
                <input type="text" name="full_name_ar" required placeholder="مدير النظام" class="w-full px-3 py-2 text-sm border rounded-xs" />
              </div>
              <div>
                <label class="block text-xs font-medium text-ink mb-1.5">Name (English)</label>
                <input type="text" name="full_name_en" required placeholder="System Admin" class="w-full px-3 py-2 text-sm border rounded-xs" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-medium text-ink mb-1.5">${esc(t('login.password'))}</label>
              <input type="password" name="password" required minlength="4" autocomplete="new-password" class="w-full px-3 py-2 text-sm border rounded-xs" />
            </div>
            <div>
              <label class="block text-xs font-medium text-ink mb-1.5">${esc(t('login.confirm_password'))}</label>
              <input type="password" name="confirm_password" required minlength="4" autocomplete="new-password" class="w-full px-3 py-2 text-sm border rounded-xs" />
            </div>
            <div id="auth-error" class="text-xs text-red-700 hidden"></div>
            <button type="submit" id="auth-submit" class="btn btn-primary w-full" style="min-height: 38px">
              ${esc(t('login.setup_submit'))}
            </button>
          </form>
        `
            : `
          <form id="login-form" class="space-y-4">
            <div>
              <label class="block text-xs font-medium text-ink mb-1.5">${esc(t('login.username'))}</label>
              <input type="text" name="username" required autocomplete="username" class="w-full px-3 py-2 text-sm border rounded-xs ltr-num" />
            </div>
            <div>
              <label class="block text-xs font-medium text-ink mb-1.5">${esc(t('login.password'))}</label>
              <input type="password" name="password" required autocomplete="current-password" class="w-full px-3 py-2 text-sm border rounded-xs" />
            </div>
            <div id="auth-error" class="text-xs text-red-700 hidden"></div>
            <button type="submit" id="auth-submit" class="btn btn-primary w-full" style="min-height: 38px">
              ${esc(t('login.submit'))}
            </button>
          </form>
        `
        }
      </div>

      <div class="text-center text-xs text-ink-muted">
        ${esc(t('app.compliance_badge'))}
      </div>
    </div>
  `;
}

export function bindLoginEvents() {
  document.querySelectorAll('[data-login-lang]').forEach((btn) => {
    btn.addEventListener('click', () => setLang(btn.dataset.loginLang));
  });

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleTheme();
      const label = t(state.theme === 'dark' ? 'theme.light' : 'theme.dark');
      btn.setAttribute('aria-label', label);
      btn.title = label;
    });
  });

  const errEl = document.getElementById('auth-error');
  const submitBtn = document.getElementById('auth-submit');

  const setupForm = document.getElementById('setup-form');
  if (setupForm) {
    setupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(setupForm).entries());
      if (String(fd.password).length < 4) {
        errEl.textContent = t('login.pw_short');
        errEl.classList.remove('hidden');
        return;
      }
      if (fd.password !== fd.confirm_password) {
        errEl.textContent = t('login.pw_mismatch');
        errEl.classList.remove('hidden');
        return;
      }
      errEl.classList.add('hidden');
      submitBtn.disabled = true;
      try {
        await api.setupAdmin(fd);
        window.location.hash = '#/dashboard';
      } catch (err) {
        submitBtn.disabled = false;
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      }
    });
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(loginForm).entries());
      errEl.classList.add('hidden');
      submitBtn.disabled = true;
      try {
        await api.login(fd.username, fd.password);
        window.location.hash = '#/dashboard';
      } catch (err) {
        submitBtn.disabled = false;
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      }
    });
  }
}
