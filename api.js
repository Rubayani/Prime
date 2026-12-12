window.PrimeAPI = (() => {
  const BASE_URL = 'https://prime-api.real-abo3abd.workers.dev';
  const TOKEN_KEY = 'prime_hr_token';
  const USER_KEY = 'prime_hr_user';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch {
      return null;
    }
  }

  function setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function can(moduleKey, action = 'can_view') {
    const user = getUser();
    if (!user) return false;
    if (user.role_key === 'admin') return true;
    const perm = (user.permissions || []).find(p => p.module_key === moduleKey);
    return Boolean(perm && perm[action]);
  }

  async function request(path, options = {}) {
    const token = getToken();
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

    if (res.status === 401 && path !== '/api/auth/login') {
      clearSession();
      window.dispatchEvent(new Event('prime:unauthorized'));
      throw new Error('انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً');
    }

    return res;
  }

  async function json(path, options = {}) {
    const res = await request(path, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `خطأ من الخادم (${res.status})`);
    }
    return data;
  }

  async function login(username, password) {
    const data = await json('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setSession(data.token, data.user);
    return data.user;
  }

  async function download(path, filename) {
    const res = await request(path);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'فشل تحميل الملف');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return { BASE_URL, getToken, getUser, setSession, clearSession, can, request, json, login, download };
})();
