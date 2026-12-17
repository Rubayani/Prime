import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STAFF_EMPLOYEES, STAFF_DOCUMENTS } from './staff-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.PRIME_DB_PATH || path.join(__dirname, 'prime-hr.db');
const BACKUP_DIR = path.join(__dirname, 'backups');

export const db = new Database(DB_PATH);

// Performance & durability pragmas
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('busy_timeout = 5000');
db.pragma('temp_store = MEMORY');
db.pragma('cache_size = -16000');
db.pragma('foreign_keys = ON');

// Lock down SQLite file permissions (owner read/write only on Linux)
function tightenDbPermissions() {
  for (const suffix of ['', '-wal', '-shm']) {
    const p = DB_PATH + suffix;
    try {
      if (fs.existsSync(p)) fs.chmodSync(p, 0o600);
    } catch {
      // ignore on Windows
    }
  }
}

// Initialize schema
const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
db.exec(schemaSql);

// Safe additive migrations for existing prime-hr.db files
function runMigrations() {
  const empCols = db.prepare(`PRAGMA table_info(hr_employees)`).all().map((c) => c.name);
  if (!empCols.includes('biotime_code')) {
    db.exec(`ALTER TABLE hr_employees ADD COLUMN biotime_code TEXT DEFAULT NULL`);
  }
  db.exec(`CREATE INDEX IF NOT EXISTS idx_hr_employees_biotime ON hr_employees(biotime_code)`);

  const attCols = db.prepare(`PRAGMA table_info(hr_attendance_logs)`).all();
  const attNames = attCols.map((c) => c.name);
  const empIdCol = attCols.find((c) => c.name === 'employee_id');

  if ((empIdCol && empIdCol.notnull === 1) || !attNames.includes('biotime_code')) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      CREATE TABLE IF NOT EXISTS hr_attendance_logs_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employee_id INTEGER,
        biotime_code TEXT DEFAULT NULL,
        bio_name TEXT DEFAULT '',
        terminal_alias TEXT DEFAULT '',
        work_date TEXT NOT NULL,
        check_in TEXT NOT NULL,
        check_out TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'present',
        late_minutes INTEGER NOT NULL DEFAULT 0,
        overtime_minutes INTEGER NOT NULL DEFAULT 0,
        source TEXT NOT NULL DEFAULT 'manual',
        FOREIGN KEY (employee_id) REFERENCES hr_employees(id) ON DELETE SET NULL
      );
      INSERT INTO hr_attendance_logs_new (id, employee_id, work_date, check_in, check_out, status, late_minutes, overtime_minutes, source)
      SELECT id, employee_id, work_date, check_in, check_out, status, late_minutes, overtime_minutes, source FROM hr_attendance_logs;
      DROP TABLE hr_attendance_logs;
      ALTER TABLE hr_attendance_logs_new RENAME TO hr_attendance_logs;
      CREATE INDEX IF NOT EXISTS idx_hr_attendance_date ON hr_attendance_logs(work_date);
      CREATE INDEX IF NOT EXISTS idx_hr_attendance_emp_date ON hr_attendance_logs(employee_id, work_date);
      PRAGMA foreign_keys = ON;
    `);
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS hr_attendance_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      work_date TEXT NOT NULL,
      note_type TEXT NOT NULL DEFAULT 'excused_absence',
      reason TEXT NOT NULL DEFAULT '',
      updated_by TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT '',
      UNIQUE(employee_id, work_date),
      FOREIGN KEY (employee_id) REFERENCES hr_employees(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_hr_att_notes_date ON hr_attendance_notes(work_date);
    CREATE INDEX IF NOT EXISTS idx_hr_loans_emp_status ON hr_employee_loans(employee_id, status);
    CREATE INDEX IF NOT EXISTS idx_biotime_emp ON biotime_punches(employee_id);
    PRAGMA optimize;
  `);
}

runMigrations();
tightenDbPermissions();

// In-memory BioTime sync status to prevent unnecessary SQLite WAL writes on 0-punch cycles
export const runtimeBioTime = {
  lastSync: null,
  lastError: '',
};

export function checkpointWal() {
  try {
    db.pragma('wal_checkpoint(TRUNCATE)');
    tightenDbPermissions();
  } catch (err) {
    console.warn('[DB] WAL checkpoint warning:', err.message);
  }
}

export async function runDailyBackup() {
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true, mode: 0o700 });
    try {
      fs.chmodSync(BACKUP_DIR, 0o700);
    } catch {
      // Windows no-op
    }
    const today = nowRiyadhStamp().slice(0, 10);
    const dest = path.join(BACKUP_DIR, `prime-hr-${today}.db`);
    if (!fs.existsSync(dest)) {
      await db.backup(dest);
      try {
        fs.chmodSync(dest, 0o600);
      } catch {
        // Windows no-op
      }
      console.log(`[DB] Created daily online backup: ${dest}`);
    }
    // Rotate: keep last 7 backups
    const files = fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => /^prime-hr-\d{4}-\d{2}-\d{2}\.db$/.test(f))
      .sort();
    while (files.length > 7) {
      const oldest = files.shift();
      fs.unlinkSync(path.join(BACKUP_DIR, oldest));
    }
  } catch (err) {
    console.warn('[DB] Daily backup warning:', err.message);
  }
}

let maintenanceTimer = null;
export function startDbMaintenance() {
  // Initial checkpoint & today's backup shortly after boot
  setTimeout(() => {
    checkpointWal();
    runDailyBackup();
  }, 5000).unref();

  // Hourly WAL truncate + daily backup check
  maintenanceTimer = setInterval(() => {
    checkpointWal();
    runDailyBackup();
  }, 60 * 60 * 1000);
  maintenanceTimer.unref();
}

export function stopDbMaintenance() {
  if (maintenanceTimer) clearInterval(maintenanceTimer);
}

export function calculateGOSI(basicSalary, nationality) {
  const capped = Math.min(Number(basicSalary || 0), 45000);
  const isSaudi = nationality === 'Saudi';
  return {
    employee: Math.round(capped * (isSaudi ? 0.0975 : 0) * 100) / 100,
    employer: Math.round(capped * (isSaudi ? 0.1175 : 0.02) * 100) / 100,
  };
}

export function calculateOvertimePay(overtimeMinutes, basicSalary) {
  if (!overtimeMinutes || !basicSalary) return 0;
  return Math.round(((overtimeMinutes / 60) * (basicSalary / 240) * 1.5) * 100) / 100;
}

export function isOvernightShift(shift) {
  if (!shift) return false;
  const [sh, sm] = String(shift.start_time || '09:00').split(':').map(Number);
  const [eh, em] = String(shift.end_time || '17:00').split(':').map(Number);
  return eh * 60 + em <= sh * 60 + sm;
}

export function calculateAttendanceMetrics(checkIn, checkOut, shift) {
  if (!checkIn || checkIn === '--:--' || !shift) {
    return { late_minutes: 0, overtime_minutes: 0 };
  }
  const toMin = (t) => {
    const [h, m] = String(t).split(':').map(Number);
    return h * 60 + m;
  };
  const sStart = toMin(shift.start_time);
  const sEnd = toMin(shift.end_time);
  const shiftDuration = sEnd > sStart ? sEnd - sStart : sEnd + 1440 - sStart;

  const actualIn = toMin(checkIn);
  let lateDiff = actualIn - sStart;
  if (lateDiff < -720) lateDiff += 1440;
  const grace = Number(shift.grace_minutes || 0);
  const late_minutes = lateDiff > grace ? lateDiff : 0;

  let overtime_minutes = 0;
  if (checkOut && checkOut !== '--:--' && checkOut !== checkIn) {
    let actualOut = toMin(checkOut);
    if (actualOut <= actualIn) actualOut += 1440;
    const worked = actualOut - actualIn;
    if (worked > shiftDuration && worked <= 1200) {
      overtime_minutes = worked - shiftDuration;
    }
  }

  return { late_minutes, overtime_minutes };
}

export function nowRiyadhStamp() {
  const d = new Date(Date.now() + 3 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function getMeta(key, fallback = null) {
  const row = db.prepare(`SELECT value FROM sync_meta WHERE key = ?`).get(key);
  return row ? row.value : fallback;
}

export function setMeta(key, value) {
  const strVal = String(value);
  const prev = getMeta(key, null);
  if (prev === strVal) return; // avoid redundant WAL write
  db.prepare(`INSERT INTO sync_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(key, strVal);
}

export function appendAudit(actorAr, actorEn, moduleKey, action, summaryAr, summaryEn) {
  db.prepare(
    `INSERT INTO audit_logs (actor_ar, actor_en, module_key, action, summary_ar, summary_en, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(actorAr || 'النظام', actorEn || 'System', moduleKey, action, summaryAr, summaryEn, nowRiyadhStamp());
}

export function hasPermission(roleKey, moduleKey, action = 'can_view') {
  if (roleKey === 'admin') return true;
  const validActions = new Set(['can_view', 'can_create', 'can_edit', 'can_approve', 'can_export']);
  if (!validActions.has(action)) return false;
  const row = db
    .prepare(`SELECT can_view, can_create, can_edit, can_approve, can_export FROM role_permissions WHERE role_key = ? AND module_key = ?`)
    .get(roleKey, moduleKey);
  return Boolean(row && row[action]);
}

export function getPermissionsList(roleKey) {
  if (roleKey === 'admin') {
    const modules = ['hr_employees', 'hr_docs', 'hr_attendance', 'hr_leaves', 'hr_loans', 'hr_payroll', 'admin_settings'];
    return modules.map((m) => ({
      role_key: 'admin',
      module_key: m,
      can_view: true,
      can_create: true,
      can_edit: true,
      can_approve: true,
      can_export: true,
    }));
  }
  return db
    .prepare(`SELECT * FROM role_permissions WHERE role_key = ? ORDER BY id ASC`)
    .all(roleKey)
    .map((p) => ({
      role_key: p.role_key,
      module_key: p.module_key,
      can_view: Boolean(p.can_view),
      can_create: Boolean(p.can_create),
      can_edit: Boolean(p.can_edit),
      can_approve: Boolean(p.can_approve),
      can_export: Boolean(p.can_export),
    }));
}

export function getEmployeesWithContracts() {
  const rows = db
    .prepare(
      `SELECT e.*,
              c.id AS c_id, c.contract_type, c.qiwa_contract_no, c.start_date AS c_start_date,
              c.end_date AS c_end_date, c.basic_salary, c.housing_allowance,
              c.transport_allowance, c.other_allowances, c.gosi_registered, c.status AS c_status
       FROM hr_employees e
       LEFT JOIN hr_contracts c ON c.employee_id = e.id
       ORDER BY e.id ASC`
    )
    .all();

  return rows.map((r) => ({
    id: r.id,
    emp_code: r.emp_code,
    biotime_code: r.biotime_code || '',
    full_name_ar: r.full_name_ar,
    full_name_en: r.full_name_en,
    id_number: r.id_number,
    id_missing: Boolean(r.id_missing),
    nationality: r.nationality,
    nationality_ar: r.nationality_ar,
    department_id: r.department_id,
    shift_id: r.shift_id,
    job_title_ar: r.job_title_ar,
    job_title_en: r.job_title_en,
    iqama_profession: r.iqama_profession || '',
    mobile: r.mobile || '',
    note: r.note || '',
    hire_date: r.hire_date,
    status: r.status,
    iban: r.iban,
    salary_from_sheet: Boolean(r.salary_from_sheet),
    contract: {
      id: r.c_id,
      contract_type: r.contract_type || 'fixed',
      qiwa_contract_no: r.qiwa_contract_no || '',
      start_date: r.c_start_date || r.hire_date,
      end_date: r.c_end_date || null,
      basic_salary: Number(r.basic_salary || 0),
      housing_allowance: Number(r.housing_allowance || 0),
      transport_allowance: Number(r.transport_allowance || 0),
      other_allowances: Number(r.other_allowances || 0),
      gosi_registered: Boolean(r.gosi_registered),
      status: r.c_status || 'active',
    },
  }));
}

export function rebuildDraftPayrollRun(periodMonth = '2026-12') {
  const run = db.prepare(`SELECT * FROM hr_payroll_runs WHERE period_month = ?`).get(periodMonth);
  if (!run || run.status !== 'draft') return;

  const employees = getEmployeesWithContracts().filter((e) => e.status === 'active');
  const attendance = db.prepare(`SELECT * FROM hr_attendance_logs WHERE employee_id IS NOT NULL AND work_date LIKE ?`).all(`${periodMonth}%`);
  const leaves = db
    .prepare(`SELECT * FROM hr_leave_requests WHERE leave_type = 'unpaid' AND status = 'approved' AND start_date LIKE ?`)
    .all(`${periodMonth}%`);
  const loans = db.prepare(`SELECT * FROM hr_employee_loans WHERE status = 'active' AND remaining_balance > 0`).all();

  const tx = db.transaction(() => {
    db.prepare(`DELETE FROM hr_payroll_items WHERE payroll_run_id = ?`).run(run.id);

    const ins = db.prepare(
      `INSERT INTO hr_payroll_items (
        payroll_run_id, employee_id, emp_code, full_name_ar, full_name_en, id_number, nationality, iban,
        basic_salary, housing_allowance, transport_allowance, other_allowances,
        overtime_amount, gosi_employee_deduction, gosi_employer_contribution,
        unpaid_leave_deduction, loan_deduction, total_gross, total_deductions, net_salary, payment_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    let sumGross = 0;
    let sumDed = 0;
    let sumNet = 0;
    let sumEmpGosi = 0;

    for (const emp of employees) {
      const c = emp.contract;
      const grossBase = c.basic_salary + c.housing_allowance + c.transport_allowance + c.other_allowances;
      const otMin = attendance.filter((a) => a.employee_id === emp.id).reduce((s, a) => s + (a.overtime_minutes || 0), 0);
      const overtimeAmount = calculateOvertimePay(otMin, c.basic_salary);
      const gosi = calculateGOSI(c.basic_salary, emp.nationality);
      const unpaidDays = leaves.filter((l) => l.employee_id === emp.id).reduce((s, l) => s + l.total_days, 0);
      const unpaidDed = Math.round((grossBase / 30) * unpaidDays * 100) / 100;
      const loan = loans.find((ln) => ln.employee_id === emp.id);
      const loanDed = loan ? Math.min(loan.monthly_deduction, loan.remaining_balance) : 0;

      const totalGross = Math.round((grossBase + overtimeAmount) * 100) / 100;
      const totalDed = Math.round((gosi.employee + unpaidDed + loanDed) * 100) / 100;
      const net = Math.round((totalGross - totalDed) * 100) / 100;

      sumGross += totalGross;
      sumDed += totalDed;
      sumNet += net;
      sumEmpGosi += gosi.employer;

      ins.run(
        run.id,
        emp.id,
        emp.emp_code,
        emp.full_name_ar,
        emp.full_name_en,
        emp.id_number,
        emp.nationality,
        emp.iban,
        c.basic_salary,
        c.housing_allowance,
        c.transport_allowance,
        c.other_allowances,
        overtimeAmount,
        gosi.employee,
        gosi.employer,
        unpaidDed,
        loanDed,
        totalGross,
        totalDed,
        net,
        'pending'
      );
    }

    db.prepare(
      `UPDATE hr_payroll_runs
       SET total_gross = ?, total_deductions = ?, total_net = ?, total_employer_gosi = ?
       WHERE id = ?`
    ).run(
      Math.round(sumGross * 100) / 100,
      Math.round(sumDed * 100) / 100,
      Math.round(sumNet * 100) / 100,
      Math.round(sumEmpGosi * 100) / 100,
      run.id
    );
  });

  tx();
}

export function seedIfEmpty() {
  const count = db.prepare(`SELECT COUNT(*) AS c FROM hr_employees`).get().c;
  if (count > 0) return;

  console.log('Seeding SQLite database from staff.xlsx records...');

  const tx = db.transaction(() => {
    const depts = [
      [1, 'الإدارة والمكتب', 'Management & Office', 1],
      [2, 'الكاشير وخدمة العملاء', 'Cashiers & Customer Service', 14],
      [3, 'الإشراف والأمن', 'Supervision & Security', 2],
      [4, 'المستودع والخدمات', 'Warehouse & Services', 8],
      [5, 'الصالة والأقسام التجارية', 'Sales Floor & Departments', 11],
    ];
    const insDept = db.prepare(`INSERT INTO departments (id, name_ar, name_en, manager_employee_id) VALUES (?, ?, ?, ?)`);
    for (const d of depts) insDept.run(...d);

    const shifts = [
      [1, 'المكتب (9 - 5)', 'Office (9–5)', '09:00', '17:00', 15],
      [2, 'كاشير صباحي (9 ساعات)', 'Cashier Morning (9h)', '07:00', '16:00', 10],
      [3, 'كاشير مسائي (9 ساعات)', 'Cashier Evening (9h)', '15:00', '00:00', 10],
      [4, 'كاشير آخر الليل (9 ساعات)', 'Cashier Late Night (9h)', '23:00', '08:00', 10],
      [5, 'الفترة الصباحية (12 ساعة)', 'Day Shift (12h)', '08:00', '20:00', 15],
      [6, 'الفترة المسائية الليلية (12 ساعة)', 'Night Shift (12h)', '20:00', '08:00', 15],
    ];
    const insShift = db.prepare(`INSERT INTO shifts (id, name_ar, name_en, start_time, end_time, grace_minutes) VALUES (?, ?, ?, ?, ?, ?)`);
    for (const s of shifts) insShift.run(...s);

    const insEmp = db.prepare(
      `INSERT INTO hr_employees (
        id, emp_code, full_name_ar, full_name_en, id_number, id_missing, nationality, nationality_ar,
        department_id, shift_id, job_title_ar, job_title_en, iqama_profession, mobile, note,
        hire_date, status, iban, salary_from_sheet
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insCon = db.prepare(
      `INSERT INTO hr_contracts (
        employee_id, contract_type, qiwa_contract_no, start_date, end_date,
        basic_salary, housing_allowance, transport_allowance, other_allowances, gosi_registered, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const e of STAFF_EMPLOYEES) {
      insEmp.run(
        e.id,
        e.emp_code,
        e.full_name_ar,
        e.full_name_en,
        e.id_number,
        e.id_missing ? 1 : 0,
        e.nationality,
        e.nationality_ar,
        e.department_id,
        e.shift_id,
        e.job_title_ar,
        e.job_title_en,
        e.iqama_profession || '',
        e.mobile || '',
        e.note || '',
        e.hire_date,
        e.status,
        e.iban,
        e.salary_from_sheet ? 1 : 0
      );
      const c = e.contract;
      insCon.run(
        e.id,
        c.contract_type,
        c.qiwa_contract_no,
        c.start_date,
        c.end_date,
        c.basic_salary,
        c.housing_allowance,
        c.transport_allowance,
        c.other_allowances,
        c.gosi_registered ? 1 : 0,
        c.status
      );
    }

    const insDoc = db.prepare(
      `INSERT INTO hr_employee_documents (id, employee_id, doc_type, doc_number, issue_date, expiry_date, r2_file_key)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const d of STAFF_DOCUMENTS) {
      insDoc.run(d.id, d.employee_id, d.doc_type, d.doc_number, d.issue_date, d.expiry_date, d.r2_file_key);
    }

    const leavesSeed = [
      [16, 'annual', '2026-12-22', '2026-12-26', 5, 'إجازة سنوية عائلية', 'Family annual vacation', 'pending', null, null],
      [10, 'unpaid', '2026-12-08', '2026-12-09', 2, 'ظروف شخصية طارئة', 'Personal urgent matters', 'approved', 2, '2026-12-06'],
      [14, 'sick', '2026-12-15', '2026-12-16', 2, 'إجازة مرضية بتقرير طبي', 'Sick leave with medical certificate', 'pending', null, null],
      [4, 'emergency', '2026-11-18', '2026-11-19', 2, 'مراجعة طارئة', 'Emergency errand', 'approved', 2, '2026-11-18'],
    ];
    const insLeave = db.prepare(
      `INSERT INTO hr_leave_requests (employee_id, leave_type, start_date, end_date, total_days, reason_ar, reason_en, status, approved_by_user_id, approved_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const l of leavesSeed) insLeave.run(...l);

    const loansSeed = [
      [4, 4000, 500, 2000, '2026-09', 'active'],
      [10, 3000, 500, 2500, '2026-11', 'active'],
      [2, 6000, 1500, 0, '2026-06', 'completed'],
    ];
    const insLoan = db.prepare(
      `INSERT INTO hr_employee_loans (employee_id, total_amount, monthly_deduction, remaining_balance, start_month, status)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const ln of loansSeed) insLoan.run(...ln);

    const perms = [
      ['hr_manager', 'hr_employees', 1, 1, 1, 1, 1],
      ['hr_manager', 'hr_docs', 1, 1, 1, 0, 1],
      ['hr_manager', 'hr_attendance', 1, 1, 1, 1, 1],
      ['hr_manager', 'hr_leaves', 1, 1, 1, 1, 1],
      ['hr_manager', 'hr_loans', 1, 1, 1, 1, 0],
      ['hr_manager', 'hr_payroll', 1, 0, 0, 0, 0],
      ['hr_manager', 'admin_settings', 1, 1, 1, 0, 0],

      ['accountant', 'hr_employees', 1, 0, 0, 0, 0],
      ['accountant', 'hr_docs', 0, 0, 0, 0, 0],
      ['accountant', 'hr_attendance', 1, 0, 0, 0, 1],
      ['accountant', 'hr_leaves', 1, 0, 0, 0, 0],
      ['accountant', 'hr_loans', 1, 1, 1, 1, 1],
      ['accountant', 'hr_payroll', 1, 1, 1, 1, 1],
      ['accountant', 'admin_settings', 0, 0, 0, 0, 0],

      ['staff', 'hr_employees', 1, 0, 0, 0, 0],
      ['staff', 'hr_docs', 1, 0, 0, 0, 0],
      ['staff', 'hr_attendance', 1, 0, 0, 0, 0],
      ['staff', 'hr_leaves', 1, 1, 0, 0, 0],
      ['staff', 'hr_loans', 1, 0, 0, 0, 0],
      ['staff', 'hr_payroll', 0, 0, 0, 0, 0],
      ['staff', 'admin_settings', 0, 0, 0, 0, 0],
    ];
    const insPerm = db.prepare(
      `INSERT INTO role_permissions (role_key, module_key, can_view, can_create, can_edit, can_approve, can_export)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const p of perms) insPerm.run(...p);

    db.prepare(`INSERT INTO hr_payroll_runs (period_month, status) VALUES ('2026-12', 'draft')`).run();
    db.prepare(`INSERT INTO hr_payroll_runs (period_month, status) VALUES ('2026-11', 'draft')`).run();

    appendAudit(
      'النظام',
      'System',
      'hr_employees',
      'INIT_SQLITE',
      `تهيئة قاعدة بيانات SQLite واستيراد ${STAFF_EMPLOYEES.length} موظف من staff.xlsx`,
      `Initialized SQLite DB and imported ${STAFF_EMPLOYEES.length} employees from staff.xlsx`
    );
  });

  tx();

  rebuildDraftPayrollRun('2026-12');
  rebuildDraftPayrollRun('2026-11');
  const nov = db.prepare(`SELECT id FROM hr_payroll_runs WHERE period_month = '2026-11'`).get();
  if (nov) {
    db.prepare(`UPDATE hr_payroll_runs SET status = 'paid' WHERE id = ?`).run(nov.id);
    db.prepare(`UPDATE hr_payroll_items SET payment_status = 'paid' WHERE payroll_run_id = ?`).run(nov.id);
  }
}

// Role-scoped bootstrap payload: never leaks payroll, docs, users, or audit logs to unauthorized roles
export function getBootstrapData(user = { role_key: 'admin' }) {
  const roleKey = user?.role_key || 'staff';
  const canViewEmps = hasPermission(roleKey, 'hr_employees', 'can_view');
  const canViewDocs = hasPermission(roleKey, 'hr_docs', 'can_view');
  const canViewAtt = hasPermission(roleKey, 'hr_attendance', 'can_view');
  const canViewLeaves = hasPermission(roleKey, 'hr_leaves', 'can_view');
  const canViewLoans = hasPermission(roleKey, 'hr_loans', 'can_view');
  const canViewPayroll = hasPermission(roleKey, 'hr_payroll', 'can_view');
  const canViewSettings = hasPermission(roleKey, 'admin_settings', 'can_view');
  const isAdmin = roleKey === 'admin';

  const departments = db.prepare(`SELECT * FROM departments ORDER BY id ASC`).all();
  const shifts = db.prepare(`SELECT * FROM shifts ORDER BY id ASC`).all();

  // Strip sensitive payroll IBANs/salaries for read-only staff role
  let employees = canViewEmps ? getEmployeesWithContracts() : [];
  if (roleKey === 'staff') {
    employees = employees.map((e) => ({
      ...e,
      iban: 'SA**********************',
      id_number: e.id_missing ? '' : '**********',
      contract: { ...e.contract, basic_salary: 0, housing_allowance: 0, transport_allowance: 0, other_allowances: 0 },
    }));
  }

  const documents = canViewDocs ? db.prepare(`SELECT * FROM hr_employee_documents ORDER BY id DESC`).all() : [];
  const attendance = canViewAtt
    ? db.prepare(`SELECT * FROM hr_attendance_logs ORDER BY work_date DESC, check_in DESC, id DESC LIMIT 1000`).all()
    : [];
  const attendance_notes = canViewAtt
    ? db.prepare(`SELECT * FROM hr_attendance_notes ORDER BY work_date DESC, id DESC LIMIT 1000`).all()
    : [];
  const leaves = canViewLeaves ? db.prepare(`SELECT * FROM hr_leave_requests ORDER BY id DESC`).all() : [];
  const loans = canViewLoans ? db.prepare(`SELECT * FROM hr_employee_loans ORDER BY id DESC`).all() : [];

  const role_permissions = db
    .prepare(`SELECT * FROM role_permissions ORDER BY id ASC`)
    .all()
    .map((p) => ({
      role_key: p.role_key,
      module_key: p.module_key,
      can_view: Boolean(p.can_view),
      can_create: Boolean(p.can_create),
      can_edit: Boolean(p.can_edit),
      can_approve: Boolean(p.can_approve),
      can_export: Boolean(p.can_export),
    }));

  const audit_logs = canViewSettings ? db.prepare(`SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100`).all() : [];

  const users = isAdmin
    ? db
        .prepare(`SELECT id, username, full_name_ar, full_name_en, role_key, is_active, created_at, last_login_at FROM users ORDER BY id ASC`)
        .all()
        .map((u) => ({ ...u, is_active: Boolean(u.is_active) }))
    : [];

  let payroll_runs = [];
  if (canViewPayroll) {
    const runs = db.prepare(`SELECT * FROM hr_payroll_runs ORDER BY period_month DESC`).all();
    const getItems = db.prepare(`SELECT * FROM hr_payroll_items WHERE payroll_run_id = ? ORDER BY employee_id ASC`);
    payroll_runs = runs.map((r) => ({ ...r, items: getItems.all(r.id) }));
  }

  const punchCount = db.prepare(`SELECT COUNT(*) AS c FROM biotime_punches`).get().c;
  const linkedCount = db.prepare(`SELECT COUNT(*) AS c FROM hr_employees WHERE biotime_code IS NOT NULL AND biotime_code != ''`).get().c;
  const unlinked_biotime_badges =
    canViewAtt && hasPermission(roleKey, 'hr_employees', 'can_edit')
      ? db
          .prepare(
            `SELECT biotime_code, MAX(bio_name) AS bio_name, COUNT(*) AS punch_count
             FROM biotime_punches
             WHERE employee_id IS NULL
             GROUP BY biotime_code
             ORDER BY CAST(biotime_code AS INTEGER) ASC, biotime_code ASC`
          )
          .all()
      : [];

  return {
    departments,
    shifts,
    employees,
    documents,
    attendance,
    attendance_notes,
    leaves,
    loans,
    payroll_runs,
    role_permissions,
    audit_logs,
    users,
    unlinked_biotime_badges,
    biotime_status: {
      configured: Boolean(process.env.BIOTIME_USERNAME && process.env.BIOTIME_PASSWORD),
      last_sync: runtimeBioTime.lastSync || getMeta('biotime_last_sync', null),
      last_error: runtimeBioTime.lastError || getMeta('biotime_last_error', ''),
      total_punches: punchCount,
      linked_employees: linkedCount,
    },
  };
}
