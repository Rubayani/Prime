import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

// Load local .env file before importing modules that read process.env
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

const {
  db,
  seedIfEmpty,
  getBootstrapData,
  rebuildDraftPayrollRun,
  appendAudit,
  hasPermission,
  getPermissionsList,
  nowRiyadhStamp,
  checkpointWal,
  startDbMaintenance,
  stopDbMaintenance,
} = await import('./db.mjs');
const {
  ingestTransactions,
  syncFromBioTime,
  startBioTimeScheduler,
  stopBioTimeScheduler,
  relinkEmployeeBioTime,
  recalculateAttendanceForDates,
  listBioTimeEmployees,
  createBioTimeEmployee,
  updateBioTimeEmployee,
  deleteBioTimeEmployee,
} = await import('./biotime.mjs');
const { hashPassword, verifyPassword, signJwt, verifyJwt, timingSafeTokenEqual } = await import('./auth.mjs');
const {
  isTrustedProxyOrLocal,
  getClientIp,
  getCorsHeaders,
  getSecurityHeaders,
  createRateLimiter,
} = await import('./security.mjs');
const {
  validateUserCreate,
  validateEmployeeCreate,
  validateEmployeeUpdate,
  validateRbacPayload,
  validateShiftPayload,
  validateDocumentPayload,
  validateAttendancePayload,
  validateLeavePayload,
  validateLeaveDecision,
  validateLoanPayload,
} = await import('./validate.mjs');

const PORT = Number(process.env.PORT) || 3005;
const ALLOW_DIRECT_PORT = process.env.ALLOW_DIRECT_PORT === '1';

// Rate limiter
const apiLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 180 }); // 180 req / min

seedIfEmpty();
startDbMaintenance();
startBioTimeScheduler();

function sendJson(req, res, status, data, extraHeaders = {}) {
  const bodyStr = JSON.stringify(data);
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    ...getSecurityHeaders(),
    ...getCorsHeaders(req),
    ...extraHeaders,
  };

  const acceptEnc = String(req.headers['accept-encoding'] || '');
  if (bodyStr.length >= 1024 && acceptEnc.includes('gzip')) {
    const compressed = zlib.gzipSync(bodyStr);
    headers['Content-Encoding'] = 'gzip';
    headers['Content-Length'] = String(compressed.length);
    headers['Vary'] = headers['Vary'] ? `${headers['Vary']}, Accept-Encoding` : 'Accept-Encoding';
    res.writeHead(status, headers);
    res.end(compressed);
    return;
  }

  const buf = Buffer.from(bodyStr, 'utf-8');
  headers['Content-Length'] = String(buf.length);
  res.writeHead(status, headers);
  res.end(buf);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const ct = String(req.headers['content-type'] || '').toLowerCase();
    if (req.headers['content-length'] && Number(req.headers['content-length']) > 0 && !ct.includes('application/json')) {
      const err = new Error('Content-Type must be application/json');
      err.statusCode = 415;
      return reject(err);
    }

    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        const err = new Error('Request payload exceeds 1MB limit');
        err.statusCode = 413;
        req.destroy();
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf-8')));
      } catch {
        const err = new Error('Invalid JSON payload');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function authenticateRequest(req) {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const payload = verifyJwt(token);
  if (!payload || !payload.sub) return null;

  const user = db
    .prepare(`SELECT id, username, full_name_ar, full_name_en, role_key, is_active FROM users WHERE id = ?`)
    .get(Number(payload.sub));
  if (!user || !user.is_active) return null;
  return user;
}

const server = http.createServer(async (req, res) => {
  // Enforce private nginx proxy / localhost access on port 3005 unless explicitly overridden
  if (!ALLOW_DIRECT_PORT && !isTrustedProxyOrLocal(req.socket?.remoteAddress)) {
    return sendJson(req, res, 403, { error: 'Direct port access forbidden; use nginx proxy' });
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { ...getSecurityHeaders(), ...getCorsHeaders(req) });
    return res.end();
  }

  const clientIp = getClientIp(req);
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname.replace(/^\/HR(?=\/api)/i, '');

  // General API rate limit
  const rl = apiLimiter(clientIp);
  if (!rl.allowed) {
    return sendJson(req, res, 429, { error: 'Too many requests' }, { 'Retry-After': String(rl.retryAfterSec) });
  }

  try {
    // -------------------------------------------------------------------------
    // Public endpoints (minimal info disclosure)
    // -------------------------------------------------------------------------
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(req, res, 200, { ok: true, status: 'healthy' });
    }

    if (req.method === 'GET' && pathname === '/api/auth/status') {
      const userCount = db.prepare(`SELECT COUNT(*) AS c FROM users`).get().c;
      return sendJson(req, res, 200, { setup_required: userCount === 0 });
    }

    // One-time initial Admin Setup (locked permanently once first user exists)
    if (req.method === 'POST' && pathname === '/api/auth/setup') {
      const userCount = db.prepare(`SELECT COUNT(*) AS c FROM users`).get().c;
      if (userCount > 0) {
        return sendJson(req, res, 403, { error: 'Setup already completed' });
      }
      const raw = await readBody(req);
      const { value, error } = validateUserCreate({ ...raw, role_key: 'admin' });
      if (error) return sendJson(req, res, 400, { error });

      const pwHash = hashPassword(value.password);
      const now = nowRiyadhStamp();
      const info = db
        .prepare(
          `INSERT INTO users (username, full_name_ar, full_name_en, password_hash, role_key, is_active, created_at, last_login_at)
           VALUES (?, ?, ?, ?, 'admin', 1, ?, ?)`
        )
        .run(value.username, value.full_name_ar, value.full_name_en, pwHash, now, now);

      const user = {
        id: Number(info.lastInsertRowid),
        username: value.username,
        full_name_ar: value.full_name_ar,
        full_name_en: value.full_name_en,
        role_key: 'admin',
      };
      const token = signJwt({ sub: user.id, username: user.username, role_key: user.role_key });
      appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'ADMIN_SETUP', `إعداد حساب مدير النظام الأول (${user.username})`, `Initial admin account created (${user.username})`);
      return sendJson(req, res, 201, { ok: true, token, user, permissions: getPermissionsList('admin') });
    }

    // Login (PBKDF2 + 12h HS256 JWT + brute-force rate limiting)
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const raw = await readBody(req);
      const username = String(raw.username || '').trim().toLowerCase();
      const password = String(raw.password || '');
      if (!username || !password) {
        return sendJson(req, res, 400, { error: 'Username and password are required' });
      }

      const row = db.prepare(`SELECT * FROM users WHERE username = ?`).get(username);
      if (!row || !row.is_active || !verifyPassword(password, row.password_hash)) {
        return sendJson(req, res, 401, { error: 'Invalid username or password' });
      }

      db.prepare(`UPDATE users SET last_login_at = ? WHERE id = ?`).run(nowRiyadhStamp(), row.id);
      const user = {
        id: row.id,
        username: row.username,
        full_name_ar: row.full_name_ar,
        full_name_en: row.full_name_en,
        role_key: row.role_key,
      };
      const token = signJwt({ sub: user.id, username: user.username, role_key: user.role_key });
      return sendJson(req, res, 200, { ok: true, token, user, permissions: getPermissionsList(user.role_key) });
    }

    // External BioTime push endpoint (secured by timing-safe SYNC_SECRET)
    if (req.method === 'POST' && pathname === '/api/attendance/sync') {
      const expected = process.env.SYNC_SECRET;
      const auth = String(req.headers.authorization || '');
      const supplied = auth.startsWith('Bearer ') ? auth.slice(7) : '';
      if (!expected || !timingSafeTokenEqual(supplied, expected)) {
        return sendJson(req, res, 401, { error: 'Unauthorized' });
      }
      const p = await readBody(req);
      const result = ingestTransactions(p.transactions || []);
      return sendJson(req, res, 200, { ok: true, ...result });
    }

    // -------------------------------------------------------------------------
    // Authenticated endpoints (valid JWT required from here down)
    // -------------------------------------------------------------------------
    const user = authenticateRequest(req);
    if (!user) {
      return sendJson(req, res, 401, { error: 'Authentication required' });
    }

    const requirePerm = (mod, act) => {
      if (!hasPermission(user.role_key, mod, act)) {
        sendJson(req, res, 403, { error: 'Insufficient permissions' });
        return false;
      }
      return true;
    };

    if (req.method === 'GET' && pathname === '/api/auth/me') {
      return sendJson(req, res, 200, { user, permissions: getPermissionsList(user.role_key) });
    }

    if (req.method === 'POST' && pathname === '/api/auth/change-password') {
      const raw = await readBody(req);
      const current = String(raw.current_password || '');
      const next = String(raw.new_password || '');
      if (next.length < 4 || next.length > 128) {
        return sendJson(req, res, 400, { error: 'New password must be 4-128 characters' });
      }
      const row = db.prepare(`SELECT password_hash FROM users WHERE id = ?`).get(user.id);
      if (!row || !verifyPassword(current, row.password_hash)) {
        return sendJson(req, res, 401, { error: 'Current password is incorrect' });
      }
      db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(hashPassword(next), user.id);
      appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'CHANGE_PASSWORD', `تغيير كلمة مرور الحساب (${user.username})`, `Changed account password (${user.username})`);
      return sendJson(req, res, 200, { ok: true });
    }

    // Bootstrap (role-scoped payload)
    if (req.method === 'GET' && pathname === '/api/hr/bootstrap') {
      return sendJson(req, res, 200, getBootstrapData(user));
    }

    // BioTime on-demand pull
    if (req.method === 'POST' && pathname === '/api/attendance/sync-now') {
      if (!requirePerm('hr_attendance', 'can_create')) return;
      const p = await readBody(req);
      const backfill = Math.min(30, Math.max(0, Number(p.backfill_days || 0)));
      const result = await syncFromBioTime({
        backfillDays: backfill,
        actorAr: user.full_name_ar,
        actorEn: user.full_name_en,
      });
      if (!result.ok) {
        return sendJson(req, res, 502, { ok: false, error: result.error });
      }
      return sendJson(req, res, 200, { ...result, data: getBootstrapData(user) });
    }

    // Create employee + contract
    if (req.method === 'POST' && pathname === '/api/hr/employees') {
      if (!requirePerm('hr_employees', 'can_create')) return;
      const raw = await readBody(req);
      const { value: p, error } = validateEmployeeCreate(raw);
      if (error) return sendJson(req, res, 400, { error });

      const deptExists = db.prepare(`SELECT id FROM departments WHERE id = ?`).get(p.department_id);
      const shiftExists = db.prepare(`SELECT id FROM shifts WHERE id = ?`).get(p.shift_id);
      if (!deptExists || !shiftExists) {
        return sendJson(req, res, 400, { error: 'Invalid department or shift reference' });
      }

      const maxId = db.prepare(`SELECT COALESCE(MAX(id), 0) AS m FROM hr_employees`).get().m;
      const nextId = maxId + 1;
      const empCode = p.emp_code || `EMP-${String(nextId).padStart(3, '0')}`;
      const natAr = p.nationality === 'Saudi' ? 'سعودي' : 'غير سعودي';

      const tx = db.transaction(() => {
        const info = db
          .prepare(
            `INSERT INTO hr_employees (
              emp_code, biotime_code, full_name_ar, full_name_en, id_number, id_missing, nationality, nationality_ar,
              department_id, shift_id, job_title_ar, job_title_en, mobile, hire_date, status, iban, salary_from_sheet
            ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 1)`
          )
          .run(
            empCode,
            p.biotime_code || null,
            p.full_name_ar,
            p.full_name_en,
            p.id_number,
            p.nationality,
            natAr,
            p.department_id,
            p.shift_id,
            p.job_title_ar,
            p.job_title_en,
            p.mobile,
            p.hire_date,
            p.iban
          );

        const empId = info.lastInsertRowid;
        db.prepare(
          `INSERT INTO hr_contracts (
            employee_id, contract_type, qiwa_contract_no, start_date, end_date,
            basic_salary, housing_allowance, transport_allowance, other_allowances, gosi_registered, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'active')`
        ).run(
          empId,
          p.contract_type,
          p.qiwa_contract_no || `QW-2026-${Math.floor(100000 + Math.random() * 899999)}`,
          p.hire_date,
          p.contract_type === 'unlimited' ? null : '2027-12-31',
          p.basic_salary,
          p.housing_allowance,
          p.transport_allowance,
          p.other_allowances
        );
      });

      tx();
      rebuildDraftPayrollRun('2026-12');
      appendAudit(user.full_name_ar, user.full_name_en, 'hr_employees', 'CREATE_EMPLOYEE', `إضافة الموظف ${empCode} (${p.full_name_ar})`, `Created employee ${empCode} (${p.full_name_en})`);
      return sendJson(req, res, 201, { ok: true, data: getBootstrapData(user) });
    }

    // Update employee & contract info
    const empUpdateMatch = pathname.match(/^\/api\/hr\/employees\/(\d+)$/);
    if (req.method === 'PATCH' && empUpdateMatch) {
      if (!requirePerm('hr_employees', 'can_edit')) return;
      const empId = Number(empUpdateMatch[1]);
      const existing = db.prepare(`SELECT * FROM hr_employees WHERE id = ?`).get(empId);
      if (!existing) return sendJson(req, res, 404, { error: 'Employee not found' });

      const raw = await readBody(req);
      const { value: p, error } = validateEmployeeUpdate(raw);
      if (error) return sendJson(req, res, 400, { error });

      const deptExists = db.prepare(`SELECT id FROM departments WHERE id = ?`).get(p.department_id);
      const shiftExists = db.prepare(`SELECT id FROM shifts WHERE id = ?`).get(p.shift_id);
      if (!deptExists || !shiftExists) {
        return sendJson(req, res, 400, { error: 'Invalid department or shift reference' });
      }

      const idNum = p.id_number || existing.id_number;
      const idMissing = p.id_number ? 0 : existing.id_missing;
      const ibanVal = p.iban || existing.iban;
      const hireDate = p.hire_date || existing.hire_date;

      const tx = db.transaction(() => {
        db.prepare(
          `UPDATE hr_employees
           SET full_name_ar = ?, full_name_en = ?, id_number = ?, id_missing = ?,
               nationality = ?, nationality_ar = ?, department_id = ?, shift_id = ?,
               job_title_ar = ?, job_title_en = ?, iqama_profession = ?, mobile = ?,
               note = ?, hire_date = ?, status = ?, iban = ?
           WHERE id = ?`
        ).run(
          p.full_name_ar,
          p.full_name_en,
          idNum,
          idMissing,
          p.nationality,
          p.nationality_ar,
          p.department_id,
          p.shift_id,
          p.job_title_ar,
          p.job_title_en,
          p.iqama_profession,
          p.mobile,
          p.note,
          hireDate,
          p.status,
          ibanVal,
          empId
        );

        db.prepare(
          `UPDATE hr_contracts
           SET contract_type = ?, qiwa_contract_no = ?, basic_salary = ?,
               housing_allowance = ?, transport_allowance = ?, other_allowances = ?, status = ?
           WHERE employee_id = ?`
        ).run(
          p.contract_type,
          p.qiwa_contract_no,
          p.basic_salary,
          p.housing_allowance,
          p.transport_allowance,
          p.other_allowances,
          p.status === 'active' ? 'active' : 'inactive',
          empId
        );
      });

      tx();

      if (p.biotime_code !== undefined && p.biotime_code !== (existing.biotime_code || '')) {
        relinkEmployeeBioTime(empId, p.biotime_code);
      } else if (p.shift_id !== existing.shift_id && existing.biotime_code) {
        const dates = db.prepare(`SELECT DISTINCT work_date FROM biotime_punches WHERE biotime_code = ?`).all(existing.biotime_code);
        recalculateAttendanceForDates(new Set(dates.map((d) => d.work_date)));
      }

      rebuildDraftPayrollRun('2026-12');
      appendAudit(
        user.full_name_ar,
        user.full_name_en,
        'hr_employees',
        'UPDATE_EMPLOYEE',
        `تعديل بيانات الموظف ${existing.emp_code} (${p.full_name_ar})`,
        `Updated employee ${existing.emp_code} (${p.full_name_en})`
      );
      return sendJson(req, res, 200, { ok: true, data: getBootstrapData(user) });
    }

    // Assign shift (and optional BioTime badge code)
    const empShiftMatch = pathname.match(/^\/api\/hr\/employees\/(\d+)\/shift$/);
    if (req.method === 'PATCH' && empShiftMatch) {
      if (!requirePerm('hr_employees', 'can_edit')) return;
      const empId = Number(empShiftMatch[1]);
      const body = await readBody(req);
      const emp = db.prepare(`SELECT * FROM hr_employees WHERE id = ?`).get(empId);
      const shift = db.prepare(`SELECT * FROM shifts WHERE id = ?`).get(Number(body.shift_id));
      if (!emp || !shift) return sendJson(req, res, 404, { error: 'Employee or shift not found' });

      db.prepare(`UPDATE hr_employees SET shift_id = ? WHERE id = ?`).run(shift.id, empId);

      if (body.biotime_code !== undefined) {
        const cleanCode = String(body.biotime_code || '').trim().slice(0, 32);
        relinkEmployeeBioTime(empId, cleanCode);
      } else if (emp.biotime_code) {
        const dates = db.prepare(`SELECT DISTINCT work_date FROM biotime_punches WHERE biotime_code = ?`).all(emp.biotime_code);
        recalculateAttendanceForDates(new Set(dates.map((d) => d.work_date)));
      }

      appendAudit(
        user.full_name_ar,
        user.full_name_en,
        'hr_employees',
        'ASSIGN_SHIFT',
        `تحديث وردية الموظف ${emp.full_name_ar} (${emp.emp_code}) إلى "${shift.name_ar}"`,
        `Updated shift for ${emp.full_name_en} (${emp.emp_code}) to "${shift.name_en}"`
      );
      return sendJson(req, res, 200, { ok: true, data: getBootstrapData(user) });
    }

    // Shifts CRUD
    if (req.method === 'POST' && pathname === '/api/admin/shifts') {
      if (!requirePerm('admin_settings', 'can_create')) return;
      const raw = await readBody(req);
      const { value: p, error } = validateShiftPayload(raw);
      if (error) return sendJson(req, res, 400, { error });

      db.prepare(`INSERT INTO shifts (name_ar, name_en, start_time, end_time, grace_minutes) VALUES (?, ?, ?, ?, ?)`).run(
        p.name_ar,
        p.name_en,
        p.start_time,
        p.end_time,
        p.grace_minutes
      );
      appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'CREATE_SHIFT', `إنشاء قالب وردية "${p.name_ar}" (${p.start_time} - ${p.end_time})`, `Created shift preset "${p.name_en}" (${p.start_time} - ${p.end_time})`);
      return sendJson(req, res, 201, { ok: true, data: getBootstrapData(user) });
    }

    const shiftMatch = pathname.match(/^\/api\/admin\/shifts\/(\d+)$/);
    if (shiftMatch && req.method === 'PATCH') {
      if (!requirePerm('admin_settings', 'can_edit')) return;
      const shiftId = Number(shiftMatch[1]);
      const existing = db.prepare(`SELECT * FROM shifts WHERE id = ?`).get(shiftId);
      if (!existing) return sendJson(req, res, 404, { error: 'Shift not found' });

      const raw = await readBody(req);
      const { value: p, error } = validateShiftPayload(raw);
      if (error) return sendJson(req, res, 400, { error });

      db.prepare(`UPDATE shifts SET name_ar = ?, name_en = ?, start_time = ?, end_time = ?, grace_minutes = ? WHERE id = ?`).run(
        p.name_ar,
        p.name_en,
        p.start_time,
        p.end_time,
        p.grace_minutes,
        shiftId
      );

      const dates = db
        .prepare(
          `SELECT DISTINCT bp.work_date FROM biotime_punches bp
           JOIN hr_employees e ON e.biotime_code = bp.biotime_code
           WHERE e.shift_id = ?`
        )
        .all(shiftId);
      recalculateAttendanceForDates(new Set(dates.map((d) => d.work_date)));

      appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'UPDATE_SHIFT', `تعديل قالب وردية "${p.name_ar}" (${p.start_time} - ${p.end_time})`, `Updated shift preset "${p.name_en}" (${p.start_time} - ${p.end_time})`);
      return sendJson(req, res, 200, { ok: true, data: getBootstrapData(user) });
    }

    if (shiftMatch && req.method === 'DELETE') {
      if (!requirePerm('admin_settings', 'can_edit')) return;
      const shiftId = Number(shiftMatch[1]);
      const inUse = db.prepare(`SELECT COUNT(*) AS c FROM hr_employees WHERE shift_id = ?`).get(shiftId).c;
      if (inUse > 0) return sendJson(req, res, 409, { ok: false, reason: 'in_use' });
      const existing = db.prepare(`SELECT * FROM shifts WHERE id = ?`).get(shiftId);
      if (!existing) return sendJson(req, res, 404, { ok: false, reason: 'not_found' });

      db.prepare(`DELETE FROM shifts WHERE id = ?`).run(shiftId);
      appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'DELETE_SHIFT', `حذف قالب وردية "${existing.name_ar}"`, `Deleted shift preset "${existing.name_en}"`);
      return sendJson(req, res, 200, { ok: true, data: getBootstrapData(user) });
    }

    // RBAC Role Management (admin only: create/update/delete role permissions)
    if (req.method === 'POST' && pathname === '/api/admin/rbac') {
      if (user.role_key !== 'admin') return sendJson(req, res, 403, { error: 'Admin access required' });
      const raw = await readBody(req);
      const { value: r, error } = validateRbacPayload(raw);
      if (error) return sendJson(req, res, 400, { error });

      const tx = db.transaction(() => {
        const stmt = db.prepare(
          `INSERT INTO role_permissions (role_key, module_key, can_view, can_create, can_edit, can_approve, can_export)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(role_key, module_key) DO UPDATE SET
             can_view = excluded.can_view,
             can_create = excluded.can_create,
             can_edit = excluded.can_edit,
             can_approve = excluded.can_approve,
             can_export = excluded.can_export`
        );
        for (const p of r.permissions) {
          stmt.run(r.role_key, p.module_key, p.can_view, p.can_create, p.can_edit, p.can_approve, p.can_export);
        }
      });
      tx();
      appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'SAVE_RBAC', `تحديث/إضافة صلاحيات الدور "${r.role_key}"`, `Saved RBAC permissions for role "${r.role_key}"`);
      return sendJson(req, res, 200, { ok: true, data: getBootstrapData(user) });
    }

    const rbacDelMatch = pathname.match(/^\/api\/admin\/rbac\/([a-z][a-z0-9_]{1,31})$/);
    if (rbacDelMatch && req.method === 'DELETE') {
      if (user.role_key !== 'admin') return sendJson(req, res, 403, { error: 'Admin access required' });
      const roleKey = rbacDelMatch[1];
      if (['admin', 'hr_manager', 'accountant', 'staff'].includes(roleKey)) {
        return sendJson(req, res, 400, { error: 'Built-in roles cannot be deleted' });
      }
      const inUse = db.prepare(`SELECT COUNT(*) AS c FROM users WHERE role_key = ?`).get(roleKey).c;
      if (inUse > 0) return sendJson(req, res, 409, { error: 'Role is assigned to active users' });

      db.prepare(`DELETE FROM role_permissions WHERE role_key = ?`).run(roleKey);
      appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'DELETE_RBAC', `حذف الدور المخصص "${roleKey}"`, `Deleted custom role "${roleKey}"`);
      return sendJson(req, res, 200, { ok: true, data: getBootstrapData(user) });
    }

    // Admin Users Management (admin role strictly required)
    if (req.method === 'POST' && pathname === '/api/admin/users') {
      if (user.role_key !== 'admin') return sendJson(req, res, 403, { error: 'Admin access required' });
      const raw = await readBody(req);
      const { value: u, error } = validateUserCreate(raw);
      if (error) return sendJson(req, res, 400, { error });

      const exists = db.prepare(`SELECT id FROM users WHERE username = ?`).get(u.username);
      if (exists) return sendJson(req, res, 409, { error: 'Username already exists' });

      db.prepare(
        `INSERT INTO users (username, full_name_ar, full_name_en, password_hash, role_key, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)`
      ).run(u.username, u.full_name_ar, u.full_name_en, hashPassword(u.password), u.role_key, nowRiyadhStamp());

      appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'CREATE_USER', `إنشاء حساب مستخدم "${u.username}" (${u.role_key})`, `Created user "${u.username}" (${u.role_key})`);
      return sendJson(req, res, 201, { ok: true, data: getBootstrapData(user) });
    }

    const userMatch = pathname.match(/^\/api\/admin\/users\/(\d+)$/);
    if (userMatch && req.method === 'PATCH') {
      if (user.role_key !== 'admin') return sendJson(req, res, 403, { error: 'Admin access required' });
      const targetId = Number(userMatch[1]);
      const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId);
      if (!target) return sendJson(req, res, 404, { error: 'User not found' });

      const raw = await readBody(req);
      if (raw.is_active !== undefined) {
        if (targetId === user.id && !raw.is_active) {
          return sendJson(req, res, 400, { error: 'Cannot disable your own admin account' });
        }
        db.prepare(`UPDATE users SET is_active = ? WHERE id = ?`).run(raw.is_active ? 1 : 0, targetId);
      }
      if (raw.role_key && /^[a-z][a-z0-9_]{1,31}$/.test(String(raw.role_key))) {
        if (targetId === user.id && raw.role_key !== 'admin') {
          return sendJson(req, res, 400, { error: 'Cannot demote your own admin account' });
        }
        db.prepare(`UPDATE users SET role_key = ? WHERE id = ?`).run(raw.role_key, targetId);
      }
      if (raw.new_password) {
        const pw = String(raw.new_password);
        if (pw.length < 4 || pw.length > 128) return sendJson(req, res, 400, { error: 'Password must be 4-128 characters' });
        db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(hashPassword(pw), targetId);
      }
      appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'UPDATE_USER', `تحديث حساب المستخدم "${target.username}"`, `Updated user "${target.username}"`);
      return sendJson(req, res, 200, { ok: true, data: getBootstrapData(user) });
    }

    // Documents
    if (req.method === 'POST' && pathname === '/api/hr/documents') {
      if (!requirePerm('hr_docs', 'can_create')) return;
      const raw = await readBody(req);
      const { value: p, error } = validateDocumentPayload(raw);
      if (error) return sendJson(req, res, 400, { error });

      db.prepare(
        `INSERT INTO hr_employee_documents (employee_id, doc_type, doc_number, issue_date, expiry_date, r2_file_key)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(p.employee_id, p.doc_type, p.doc_number, p.issue_date, p.expiry_date, `docs/emp-${p.employee_id}/${p.doc_type}-${Date.now()}.pdf`);
      appendAudit(user.full_name_ar, user.full_name_en, 'hr_docs', 'ADD_DOCUMENT', `إضافة وثيقة (${p.doc_type}) رقم ${p.doc_number}`, `Added ${p.doc_type} document ${p.doc_number}`);
      return sendJson(req, res, 201, { ok: true, data: getBootstrapData(user) });
    }

    // Manual Attendance
    if (req.method === 'POST' && pathname === '/api/hr/attendance') {
      if (!requirePerm('hr_attendance', 'can_create')) return;
      const raw = await readBody(req);
      const { value: p, error } = validateAttendancePayload(raw);
      if (error) return sendJson(req, res, 400, { error });

      db.prepare(
        `INSERT INTO hr_attendance_logs (employee_id, work_date, check_in, check_out, status, late_minutes, overtime_minutes, source)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'manual')`
      ).run(p.employee_id, p.work_date, p.check_in, p.check_out, p.status, p.late_minutes, p.overtime_minutes);
      rebuildDraftPayrollRun(p.work_date.slice(0, 7));
      return sendJson(req, res, 201, { ok: true, data: getBootstrapData(user) });
    }

    if (req.method === 'POST' && pathname === '/api/hr/attendance/note') {
      if (!hasPermission(user.role_key, 'hr_attendance', 'can_create') && !hasPermission(user.role_key, 'hr_attendance', 'can_edit')) {
        return sendJson(req, res, 403, { error: 'Forbidden' });
      }
      const raw = await readBody(req);
      const empId = Number(raw?.employee_id);
      const workDate = String(raw?.work_date || '').trim();
      const noteType = String(raw?.note_type || 'excused_absence').trim();
      const reason = String(raw?.reason || '').trim().slice(0, 300);

      if (!empId || !/^\d{4}-\d{2}-\d{2}$/.test(workDate)) {
        return sendJson(req, res, 400, { error: 'Valid employee_id and YYYY-MM-DD work_date required' });
      }
      const allowedTypes = new Set(['excused_absence', 'unexcused_absence', 'early_exit', 'sick', 'other']);
      if (!allowedTypes.has(noteType)) {
        return sendJson(req, res, 400, { error: 'Invalid note_type' });
      }

      const emp = db.prepare(`SELECT id, full_name_ar, full_name_en FROM hr_employees WHERE id = ?`).get(empId);
      if (!emp) return sendJson(req, res, 404, { error: 'Employee not found' });

      if (!reason) {
        db.prepare(`DELETE FROM hr_attendance_notes WHERE employee_id = ? AND work_date = ?`).run(empId, workDate);
        appendAudit(user.full_name_ar, user.full_name_en, 'hr_attendance', 'CLEAR_ATT_NOTE', `حذف سبب الحضور/الانصراف (${emp.full_name_ar} · ${workDate})`, `Cleared attendance reason (${emp.full_name_en} · ${workDate})`);
      } else {
        db.prepare(
          `INSERT INTO hr_attendance_notes (employee_id, work_date, note_type, reason, updated_by, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(employee_id, work_date) DO UPDATE SET
             note_type = excluded.note_type,
             reason = excluded.reason,
             updated_by = excluded.updated_by,
             updated_at = excluded.updated_at`
        ).run(empId, workDate, noteType, reason, user.full_name_ar || user.username, nowRiyadhStamp());
        appendAudit(user.full_name_ar, user.full_name_en, 'hr_attendance', 'SAVE_ATT_NOTE', `حفظ سبب (${emp.full_name_ar} · ${workDate}): ${reason}`, `Saved attendance reason (${emp.full_name_en} · ${workDate})`);
      }

      return sendJson(req, res, 200, { ok: true, data: getBootstrapData(user) });
    }

    // Leaves
    if (req.method === 'POST' && pathname === '/api/hr/leaves') {
      if (!requirePerm('hr_leaves', 'can_create')) return;
      const raw = await readBody(req);
      const { value: p, error } = validateLeavePayload(raw);
      if (error) return sendJson(req, res, 400, { error });

      db.prepare(
        `INSERT INTO hr_leave_requests (employee_id, leave_type, start_date, end_date, total_days, reason_ar, reason_en, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
      ).run(p.employee_id, p.leave_type, p.start_date, p.end_date, p.total_days, p.reason, p.reason);
      return sendJson(req, res, 201, { ok: true, data: getBootstrapData(user) });
    }

    const leaveMatch = pathname.match(/^\/api\/hr\/leaves\/(\d+)$/);
    if (leaveMatch && req.method === 'PATCH') {
      if (!requirePerm('hr_leaves', 'can_approve')) return;
      const leaveId = Number(leaveMatch[1]);
      const raw = await readBody(req);
      const { value: p, error } = validateLeaveDecision(raw);
      if (error) return sendJson(req, res, 400, { error });

      const existing = db.prepare(`SELECT * FROM hr_leave_requests WHERE id = ?`).get(leaveId);
      if (!existing) return sendJson(req, res, 404, { error: 'Leave request not found' });

      db.prepare(`UPDATE hr_leave_requests SET status = ?, approved_by_user_id = ?, approved_at = ? WHERE id = ?`).run(
        p.status,
        user.id,
        nowRiyadhStamp().slice(0, 10),
        leaveId
      );
      rebuildDraftPayrollRun(existing.start_date.slice(0, 7));
      appendAudit(user.full_name_ar, user.full_name_en, 'hr_leaves', p.status === 'approved' ? 'APPROVE_LEAVE' : 'REJECT_LEAVE', `تحديث حالة الإجازة #${leaveId} إلى ${p.status}`, `Updated leave #${leaveId} to ${p.status}`);
      return sendJson(req, res, 200, { ok: true, data: getBootstrapData(user) });
    }

    // Loans
    if (req.method === 'POST' && pathname === '/api/hr/loans') {
      if (!requirePerm('hr_loans', 'can_create')) return;
      const raw = await readBody(req);
      const { value: p, error } = validateLoanPayload(raw);
      if (error) return sendJson(req, res, 400, { error });

      db.prepare(
        `INSERT INTO hr_employee_loans (employee_id, total_amount, monthly_deduction, remaining_balance, start_month, status)
         VALUES (?, ?, ?, ?, ?, 'active')`
      ).run(p.employee_id, p.total_amount, p.monthly_deduction, p.total_amount, p.start_month);
      rebuildDraftPayrollRun(p.start_month);
      appendAudit(user.full_name_ar, user.full_name_en, 'hr_loans', 'CREATE_LOAN', `تسجيل سلفة بمبلغ ${p.total_amount} ر.س`, `Created loan of ${p.total_amount} SAR`);
      return sendJson(req, res, 201, { ok: true, data: getBootstrapData(user) });
    }

    // Payroll approve / pay
    const payApproveMatch = pathname.match(/^\/api\/hr\/payroll\/(\d{4}-\d{2})\/approve$/);
    if (payApproveMatch && req.method === 'POST') {
      if (!requirePerm('hr_payroll', 'can_approve')) return;
      const month = payApproveMatch[1];
      db.prepare(`UPDATE hr_payroll_runs SET status = 'approved' WHERE period_month = ? AND status = 'draft'`).run(month);
      appendAudit(user.full_name_ar, user.full_name_en, 'hr_payroll', 'APPROVE_PAYROLL', `اعتماد مسير رواتب ${month}`, `Approved payroll run ${month}`);
      return sendJson(req, res, 200, { ok: true, data: getBootstrapData(user) });
    }

    const payPaidMatch = pathname.match(/^\/api\/hr\/payroll\/(\d{4}-\d{2})\/pay$/);
    if (payPaidMatch && req.method === 'POST') {
      if (!requirePerm('hr_payroll', 'can_approve')) return;
      const month = payPaidMatch[1];
      const run = db.prepare(`SELECT * FROM hr_payroll_runs WHERE period_month = ? AND status = 'approved'`).get(month);
      if (run) {
        const tx = db.transaction(() => {
          db.prepare(`UPDATE hr_payroll_runs SET status = 'paid' WHERE id = ?`).run(run.id);
          db.prepare(`UPDATE hr_payroll_items SET payment_status = 'paid' WHERE payroll_run_id = ?`).run(run.id);
          const items = db.prepare(`SELECT employee_id, loan_deduction FROM hr_payroll_items WHERE payroll_run_id = ? AND loan_deduction > 0`).all(run.id);
          for (const item of items) {
            const ln = db.prepare(`SELECT * FROM hr_employee_loans WHERE employee_id = ? AND status = 'active' LIMIT 1`).get(item.employee_id);
            if (ln) {
              const rem = Math.max(0, ln.remaining_balance - item.loan_deduction);
              db.prepare(`UPDATE hr_employee_loans SET remaining_balance = ?, status = ? WHERE id = ?`).run(rem, rem === 0 ? 'completed' : 'active', ln.id);
            }
          }
        });
        tx();
        appendAudit(user.full_name_ar, user.full_name_en, 'hr_payroll', 'PAY_PAYROLL', `تأكيد صرف رواتب ${month}`, `Marked payroll run ${month} as paid`);
      }
      return sendJson(req, res, 200, { ok: true, data: getBootstrapData(user) });
    }

    // Read-only SQLite Database Explorer (Admin only, redacts password_hash)
    if (req.method === 'GET' && pathname === '/api/admin/db/tables') {
      if (user.role_key !== 'admin') return sendJson(req, res, 403, { error: 'Admin access required' });
      const rawTables = db
        .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`)
        .all();
      const tables = rawTables.map((t) => {
        const safeName = t.name.replace(/"/g, '""');
        const cols = db
          .prepare(`PRAGMA table_info("${safeName}")`)
          .all()
          .filter((c) => !(t.name === 'users' && c.name === 'password_hash'))
          .map((c) => ({ name: c.name, type: c.type || 'TEXT', pk: Boolean(c.pk), notnull: Boolean(c.notnull) }));
        const count = db.prepare(`SELECT COUNT(*) AS c FROM "${safeName}"`).get().c;
        return { name: t.name, row_count: count, columns: cols };
      });
      return sendJson(req, res, 200, { ok: true, db_name: 'prime-hr.db', tables });
    }

    const dbTableMatch = pathname.match(/^\/api\/admin\/db\/table\/([a-zA-Z0-9_]+)$/);
    if (req.method === 'GET' && dbTableMatch) {
      if (user.role_key !== 'admin') return sendJson(req, res, 403, { error: 'Admin access required' });
      const reqTable = dbTableMatch[1];
      const exists = db
        .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ? AND name NOT LIKE 'sqlite_%'`)
        .get(reqTable);
      if (!exists) return sendJson(req, res, 404, { error: 'Table not found' });

      const safeName = exists.name.replace(/"/g, '""');
      const cols = db
        .prepare(`PRAGMA table_info("${safeName}")`)
        .all()
        .filter((c) => !(exists.name === 'users' && c.name === 'password_hash'))
        .map((c) => ({ name: c.name, type: c.type || 'TEXT', pk: Boolean(c.pk) }));
      const colNames = cols.map((c) => c.name);
      const selectCols = colNames.map((c) => `"${c.replace(/"/g, '""')}"`).join(', ');

      const urlObj = new URL(req.url, 'http://localhost');
      const limit = Math.min(500, Math.max(1, Number(urlObj.searchParams.get('limit')) || 100));
      const offset = Math.max(0, Number(urlObj.searchParams.get('offset')) || 0);
      const q = (urlObj.searchParams.get('q') || '').trim();

      let whereSql = '';
      const params = [];
      if (q && colNames.length) {
        const likeVal = `%${q}%`;
        whereSql = 'WHERE ' + colNames.map((c) => `CAST("${c.replace(/"/g, '""')}" AS TEXT) LIKE ?`).join(' OR ');
        for (let i = 0; i < colNames.length; i += 1) params.push(likeVal);
      }

      const total = db.prepare(`SELECT COUNT(*) AS c FROM "${safeName}" ${whereSql}`).get(...params).c;
      const rows = db
        .prepare(`SELECT rowid AS _rowid, ${selectCols} FROM "${safeName}" ${whereSql} ORDER BY rowid DESC LIMIT ? OFFSET ?`)
        .all(...params, limit, offset);

      return sendJson(req, res, 200, {
        ok: true,
        table: exists.name,
        columns: cols,
        total,
        limit,
        offset,
        rows,
      });
    }

    // Add row to table (Admin only)
    const dbRowPostMatch = pathname.match(/^\/api\/admin\/db\/table\/([a-zA-Z0-9_]+)\/row$/);
    if (req.method === 'POST' && dbRowPostMatch) {
      if (user.role_key !== 'admin') return sendJson(req, res, 403, { error: 'Admin access required' });
      const reqTable = dbRowPostMatch[1];
      if (reqTable === 'audit_logs') return sendJson(req, res, 403, { error: 'Audit logs are immutable' });
      const exists = db
        .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ? AND name NOT LIKE 'sqlite_%'`)
        .get(reqTable);
      if (!exists) return sendJson(req, res, 404, { error: 'Table not found' });

      const safeName = exists.name.replace(/"/g, '""');
      const cols = db
        .prepare(`PRAGMA table_info("${safeName}")`)
        .all()
        .filter((c) => !(exists.name === 'users' && c.name === 'password_hash'));
      const allowedSet = new Set(cols.map((c) => c.name));
      const body = await readBody(req);
      const valuesObj = body?.values && typeof body.values === 'object' ? body.values : body;

      const insertCols = [];
      const insertVals = [];
      for (const [k, v] of Object.entries(valuesObj || {})) {
        if (!allowedSet.has(k)) continue;
        if (v === undefined) continue;
        insertCols.push(`"${k.replace(/"/g, '""')}"`);
        insertVals.push(v === '' ? null : v);
      }

      if (exists.name === 'users') {
        if (!body?.password || String(body.password).length < 4) {
          return sendJson(req, res, 400, { error: 'Password (min 4 chars) required when adding a user' });
        }
        insertCols.push('"password_hash"');
        insertVals.push(hashPassword(String(body.password)));
      }

      if (!insertCols.length) return sendJson(req, res, 400, { error: 'No valid columns provided' });

      try {
        const placeholders = insertCols.map(() => '?').join(', ');
        const info = db
          .prepare(`INSERT INTO "${safeName}" (${insertCols.join(', ')}) VALUES (${placeholders})`)
          .run(...insertVals);
        appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'DB_INSERT', `إضافة سجل في ${exists.name}`, `Inserted row into ${exists.name} (rowid=${info.lastInsertRowid})`);
        return sendJson(req, res, 201, { ok: true, rowid: Number(info.lastInsertRowid) });
      } catch (err) {
        return sendJson(req, res, 400, { error: err.message });
      }
    }

    // Update or Delete row by rowid (Admin only)
    const dbRowItemMatch = pathname.match(/^\/api\/admin\/db\/table\/([a-zA-Z0-9_]+)\/row\/(\d+)$/);
    if (dbRowItemMatch && (req.method === 'PATCH' || req.method === 'DELETE')) {
      if (user.role_key !== 'admin') return sendJson(req, res, 403, { error: 'Admin access required' });
      const reqTable = dbRowItemMatch[1];
      if (reqTable === 'audit_logs') return sendJson(req, res, 403, { error: 'Audit logs are immutable' });
      const rowId = Number(dbRowItemMatch[2]);
      const exists = db
        .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ? AND name NOT LIKE 'sqlite_%'`)
        .get(reqTable);
      if (!exists) return sendJson(req, res, 404, { error: 'Table not found' });

      const safeName = exists.name.replace(/"/g, '""');

      if (req.method === 'DELETE') {
        if (exists.name === 'users') {
          const targetUser = db.prepare(`SELECT id, role_key, is_active FROM users WHERE rowid = ?`).get(rowId);
          if (targetUser && targetUser.id === user.id) {
            return sendJson(req, res, 400, { error: 'Cannot delete your own active admin account' });
          }
          if (targetUser && targetUser.role_key === 'admin' && targetUser.is_active) {
            const adminCount = db.prepare(`SELECT COUNT(*) AS c FROM users WHERE role_key = 'admin' AND is_active = 1`).get().c;
            if (adminCount <= 1) {
              return sendJson(req, res, 400, { error: 'Cannot delete the last active admin account' });
            }
          }
        }
        try {
          const info = db.prepare(`DELETE FROM "${safeName}" WHERE rowid = ?`).run(rowId);
          if (!info.changes) return sendJson(req, res, 404, { error: 'Row not found' });
          appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'DB_DELETE', `حذف سجل من ${exists.name}`, `Deleted rowid=${rowId} from ${exists.name}`);
          return sendJson(req, res, 200, { ok: true, deleted: info.changes });
        } catch (err) {
          return sendJson(req, res, 400, { error: err.message });
        }
      }

      // PATCH
      const cols = db
        .prepare(`PRAGMA table_info("${safeName}")`)
        .all()
        .filter((c) => !(exists.name === 'users' && c.name === 'password_hash'));
      const allowedSet = new Set(cols.map((c) => c.name));
      const body = await readBody(req);
      const valuesObj = body?.values && typeof body.values === 'object' ? body.values : body;

      const sets = [];
      const vals = [];
      for (const [k, v] of Object.entries(valuesObj || {})) {
        if (!allowedSet.has(k)) continue;
        if (v === undefined) continue;
        sets.push(`"${k.replace(/"/g, '""')}" = ?`);
        vals.push(v === '' ? null : v);
      }
      if (!sets.length) return sendJson(req, res, 400, { error: 'No valid columns to update' });

      try {
        const info = db.prepare(`UPDATE "${safeName}" SET ${sets.join(', ')} WHERE rowid = ?`).run(...vals, rowId);
        if (!info.changes) return sendJson(req, res, 404, { error: 'Row not found' });
        appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'DB_UPDATE', `تعديل سجل في ${exists.name}`, `Updated rowid=${rowId} in ${exists.name}`);
        return sendJson(req, res, 200, { ok: true, updated: info.changes });
      } catch (err) {
        return sendJson(req, res, 400, { error: err.message });
      }
    }

    // Wipe entire table (Admin only, requires confirm_table match, blocks users)
    const dbWipeMatch = pathname.match(/^\/api\/admin\/db\/table\/([a-zA-Z0-9_]+)\/wipe$/);
    if (req.method === 'POST' && dbWipeMatch) {
      if (user.role_key !== 'admin') return sendJson(req, res, 403, { error: 'Admin access required' });
      const reqTable = dbWipeMatch[1];
      const exists = db
        .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = ? AND name NOT LIKE 'sqlite_%'`)
        .get(reqTable);
      if (!exists) return sendJson(req, res, 404, { error: 'Table not found' });
      if (exists.name === 'users' || exists.name === 'audit_logs') {
        return sendJson(req, res, 403, { error: `Cannot wipe protected table: ${exists.name}` });
      }

      const body = await readBody(req);
      if (body?.confirm_table !== exists.name) {
        return sendJson(req, res, 400, { error: 'Table confirmation name mismatch' });
      }

      const safeName = exists.name.replace(/"/g, '""');
      try {
        let deleted = 0;
        const tx = db.transaction(() => {
          deleted = db.prepare(`DELETE FROM "${safeName}"`).run().changes;
          try {
            db.prepare(`DELETE FROM sqlite_sequence WHERE name = ?`).run(exists.name);
          } catch {
            // sqlite_sequence may not exist
          }
        });
        tx();
        appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'DB_WIPE', `تفريغ جدول ${exists.name}`, `Wiped table ${exists.name} (${deleted} rows removed)`);
        return sendJson(req, res, 200, { ok: true, deleted });
      } catch (err) {
        return sendJson(req, res, 400, { error: err.message });
      }
    }

    // BioTime 8.5 Personnel Management (Settings / Admin)
    if (req.method === 'GET' && pathname === '/api/admin/biotime/employees') {
      if (!hasPermission(user.role_key, 'admin_settings', 'can_view')) {
        return sendJson(req, res, 403, { error: 'Forbidden' });
      }
      const result = await listBioTimeEmployees();
      return sendJson(req, res, 200, { ok: true, ...result });
    }

    if (req.method === 'POST' && pathname === '/api/admin/biotime/employees') {
      if (!hasPermission(user.role_key, 'admin_settings', 'can_edit')) {
        return sendJson(req, res, 403, { error: 'Forbidden' });
      }
      const body = await readBody(req);
      const created = await createBioTimeEmployee(body);
      appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'BIOTIME_EMP_ADD', `إضافة موظف إلى BioTime (#${body.emp_code})`, `Added employee to BioTime (#${body.emp_code})`);
      return sendJson(req, res, 201, { ok: true, employee: created });
    }

    const bioEmpMatch = pathname.match(/^\/api\/admin\/biotime\/employees\/(\d+)$/);
    if (bioEmpMatch && (req.method === 'PATCH' || req.method === 'DELETE')) {
      if (!hasPermission(user.role_key, 'admin_settings', 'can_edit')) {
        return sendJson(req, res, 403, { error: 'Forbidden' });
      }
      const bioId = Number(bioEmpMatch[1]);
      if (req.method === 'PATCH') {
        const body = await readBody(req);
        const updated = await updateBioTimeEmployee(bioId, body);
        appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'BIOTIME_EMP_EDIT', `تعديل موظف في BioTime (id=${bioId})`, `Updated BioTime employee (id=${bioId})`);
        return sendJson(req, res, 200, { ok: true, employee: updated });
      }
      await deleteBioTimeEmployee(bioId);
      appendAudit(user.full_name_ar, user.full_name_en, 'admin_settings', 'BIOTIME_EMP_DEL', `حذف موظف من BioTime (id=${bioId})`, `Removed BioTime employee (id=${bioId})`);
      return sendJson(req, res, 200, { ok: true });
    }

    return sendJson(req, res, 404, { error: 'Not found' });
  } catch (err) {
    const status = err.statusCode || 500;
    if (status >= 500) console.error('[API Error]', err);
    return sendJson(req, res, status, { error: status >= 500 ? 'Internal server error' : err.message });
  }
});

// HTTP timeout hardening against slowloris/stalled connections
server.requestTimeout = 15_000;
server.headersTimeout = 10_000;
server.keepAliveTimeout = 5_000;

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Prime HR hardened SQLite API listening on port ${PORT} (proxy-only=${!ALLOW_DIRECT_PORT})`);
});

// Graceful shutdown: flush WAL and close SQLite cleanly
function shutdown(signal) {
  console.log(`[Server] Received ${signal}, shutting down cleanly...`);
  stopBioTimeScheduler();
  stopDbMaintenance();
  server.close(() => {
    checkpointWal();
    try {
      db.close();
    } catch {
      // ignore
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
