const API_BASE = 'https://prime-api.<your-subdomain>.workers.dev';

const PrimeAPI = {
  getToken() {
    return localStorage.getItem('prime_token');
  },
  getUser() {
    const raw = localStorage.getItem('prime_user');
    return raw ? JSON.parse(raw) : null;
  },
  getPermissions() {
    const raw = localStorage.getItem('prime_perms');
    return raw ? JSON.parse(raw) : [];
  },
  can(moduleKey, action = 'can_view') {
    const perm = this.getPermissions().find((p) => p.module_key === moduleKey);
    return Boolean(perm && perm[action] === 1);
  },
  saveSession({ token, user, permissions }) {
    localStorage.setItem('prime_token', token);
    localStorage.setItem('prime_user', JSON.stringify(user));
    localStorage.setItem('prime_perms', JSON.stringify(permissions || []));
  },
  logout() {
    localStorage.removeItem('prime_token');
    localStorage.removeItem('prime_user');
    localStorage.removeItem('prime_perms');
    location.reload();
  },
  async request(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    if (res.status === 401) {
      this.logout();
      throw new Error('انتهت الجلسة، يرجى تسجيل الدخول مجدداً');
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res;
  },
  async json(path, options = {}) {
    const res = await this.request(path, options);
    return res.json();
  },
  async login(username, password) {
    const data = await this.json('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    this.saveSession(data);
    return data;
  },
  async downloadWPS(runId, periodMonth) {
    const res = await this.request(`/api/hr/payroll/runs/${runId}/export-wps`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WPS-Payroll-${periodMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
};
