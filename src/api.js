// Hardened Live API client connected to Prime HR SQLite backend via nginx (/HR/api)
// Uses real PBKDF2 + 12h HS256 JWT Bearer auth and formula-safe WPS CSV export.

import { state, notify, getToken, setSession, clearSession } from './state.js?v=14';
import { safeCsvCell } from './escape.js?v=14';

let resolvedBase = null;
let bootstrapPromise = null;

async function probeHealth(base) {
  try {
    const res = await fetch(`${base}/health`, { cache: 'no-store' });
    if (!res.ok) return false;
    const json = await res.json();
    return Boolean(json && json.ok);
  } catch {
    return false;
  }
}

export async function getApiBase() {
  if (resolvedBase) return resolvedBase;
  if (window.PRIME_API_BASE) {
    resolvedBase = window.PRIME_API_BASE.replace(/\/+$/, '');
    return resolvedBase;
  }

  const candidates = [];
  if (window.location.hostname.endsWith('.pages.dev')) {
    candidates.push('https://cycling-frame-exceptional-trackbacks.trycloudflare.com/HR/api');
  } else if (window.location.protocol.startsWith('http')) {
    candidates.push('/HR/api');
    candidates.push('/api');
  }
  const host = window.location.hostname || '100.125.113.31';
  candidates.push(`http://${host}:3005/api`);

  for (const base of candidates) {
    if (await probeHealth(base)) {
      resolvedBase = base;
      state.apiBase = base;
      return resolvedBase;
    }
  }

  throw new Error('Cannot reach Prime HR API server');
}

async function request(path, options = {}, { auth = true } = {}) {
  const base = await getApiBase();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (auth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${base}${path}`, {
    ...options,
    headers,
    cache: 'no-store',
  });

  const payload = await res.json().catch(() => ({}));

  if (res.status === 401 && auth) {
    clearSession();
    window.location.hash = '#/login';
    const err = new Error(payload.error || 'Session expired');
    err.status = 401;
    throw err;
  }

  if (!res.ok) {
    const err = new Error(payload.error || payload.reason || `HTTP ${res.status}`);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }

  if (payload && payload.data) {
    state.data = payload.data;
    notify();
  }
  return payload;
}

export const api = {
  // Public auth checks
  async authStatus() {
    return request('/auth/status', { method: 'GET' }, { auth: false });
  },

  async setupAdmin(payload) {
    const res = await request('/auth/setup', { method: 'POST', body: JSON.stringify(payload) }, { auth: false });
    setSession(res);
    return res;
  },

  async login(username, password) {
    const res = await request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }, { auth: false });
    setSession(res);
    return res;
  },

  async me() {
    const res = await request('/auth/me', { method: 'GET' });
    setSession({ user: res.user, permissions: res.permissions });
    return res;
  },

  async changePassword(current_password, new_password) {
    return request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password }),
    });
  },

  // Admin user management
  async createUser(payload) {
    return request('/admin/users', { method: 'POST', body: JSON.stringify(payload) });
  },

  async updateUser(id, payload) {
    return request(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
  },

  // GET /api/hr/bootstrap
  async bootstrap(force = false) {
    if (state.data && !force) return state.data;
    if (bootstrapPromise && !force) return bootstrapPromise;

    bootstrapPromise = (async () => {
      if (!state.user) {
        await api.me();
      }
      const data = await request('/hr/bootstrap', { method: 'GET' });
      state.data = data;
      notify();
      return data;
    })().finally(() => {
      bootstrapPromise = null;
    });

    return bootstrapPromise;
  },

  // POST /api/hr/employees
  async createEmployee(payload) {
    return request('/hr/employees', { method: 'POST', body: JSON.stringify(payload) });
  },

  // PATCH /api/hr/employees/:id
  async updateEmployee(id, payload) {
    return request(`/hr/employees/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
  },

  // POST /api/admin/rbac
  async saveRbac(role_key, permissions) {
    return request('/admin/rbac', { method: 'POST', body: JSON.stringify({ role_key, permissions }) });
  },

  // DELETE /api/admin/rbac/:role_key
  async deleteRbac(roleKey) {
    return request(`/admin/rbac/${encodeURIComponent(roleKey)}`, { method: 'DELETE' });
  },

  // PATCH /api/hr/employees/:id/shift
  async assignEmployeeShift(employeeId, shiftId, biotimeCode = undefined) {
    const body = { shift_id: Number(shiftId) };
    if (biotimeCode !== undefined) body.biotime_code = biotimeCode;
    return request(`/hr/employees/${employeeId}/shift`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  // POST /api/attendance/sync-now
  async syncBioTimeNow(backfillDays = 0) {
    return request('/attendance/sync-now', {
      method: 'POST',
      body: JSON.stringify({ backfill_days: backfillDays }),
    });
  },

  // BioTime 8.5 Personnel Management (192.168.1.41:8081)
  async listBioTimeEmployees() {
    return request('/admin/biotime/employees', { method: 'GET' });
  },

  async createBioTimeEmployee(payload) {
    return request('/admin/biotime/employees', { method: 'POST', body: JSON.stringify(payload) });
  },

  async updateBioTimeEmployee(bioId, payload) {
    return request(`/admin/biotime/employees/${bioId}`, { method: 'PATCH', body: JSON.stringify(payload) });
  },

  async deleteBioTimeEmployee(bioId) {
    return request(`/admin/biotime/employees/${bioId}`, { method: 'DELETE' });
  },

  // Shifts CRUD
  async createShift(payload) {
    return request('/admin/shifts', { method: 'POST', body: JSON.stringify(payload) });
  },

  async updateShift(id, payload) {
    return request(`/admin/shifts/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
  },

  async deleteShift(id) {
    try {
      await request(`/admin/shifts/${id}`, { method: 'DELETE' });
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: err.payload?.reason || 'error' };
    }
  },

  // Documents
  async createDocument(payload) {
    return request('/hr/documents', { method: 'POST', body: JSON.stringify(payload) });
  },

  // Attendance
  async logAttendance(payload) {
    return request('/hr/attendance', { method: 'POST', body: JSON.stringify(payload) });
  },

  async saveAttendanceNote(payload) {
    return request('/hr/attendance/note', { method: 'POST', body: JSON.stringify(payload) });
  },

  // Leaves
  async createLeave(payload) {
    return request('/hr/leaves', { method: 'POST', body: JSON.stringify(payload) });
  },

  async decideLeave(id, decision) {
    return request(`/hr/leaves/${id}`, { method: 'PATCH', body: JSON.stringify({ status: decision }) });
  },

  // Loans
  async createLoan(payload) {
    return request('/hr/loans', { method: 'POST', body: JSON.stringify(payload) });
  },

  // Payroll
  async approvePayroll(periodMonth) {
    return request(`/hr/payroll/${periodMonth}/approve`, { method: 'POST' });
  },

  async markPayrollPaid(periodMonth) {
    return request(`/hr/payroll/${periodMonth}/pay`, { method: 'POST' });
  },

  // Generate formula-injection-safe WPS CSV (UTF-8 BOM)
  buildWpsCsv(periodMonth, bank = 'ALRAJHI') {
    const runs = state.data?.payroll_runs || [];
    const run = runs.find((r) => r.period_month === periodMonth);
    if (!run) return '';
    const header = 'EmployeeCode,EmployeeName,NationalID,BankCode,IBAN,BasicSalary,HousingAllowance,OtherEarnings,Deductions,NetSalary,Reference';
    const rows = run.items.map((item) => {
      const otherEarn = item.transport_allowance + item.other_allowances + item.overtime_amount;
      return [
        safeCsvCell(item.emp_code),
        safeCsvCell(item.full_name_en),
        safeCsvCell(item.id_number),
        safeCsvCell(bank),
        safeCsvCell(item.iban),
        Number(item.basic_salary).toFixed(2),
        Number(item.housing_allowance).toFixed(2),
        Number(otherEarn).toFixed(2),
        Number(item.total_deductions).toFixed(2),
        Number(item.net_salary).toFixed(2),
        safeCsvCell(`SAL-${periodMonth}-${item.emp_code}`),
      ].join(',');
    });
    return '\uFEFF' + [header, ...rows].join('\n');
  },
};
