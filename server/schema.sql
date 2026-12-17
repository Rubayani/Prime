PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER,
  username TEXT NOT NULL UNIQUE,
  full_name_ar TEXT NOT NULL,
  full_name_en TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role_key TEXT NOT NULL DEFAULT 'staff',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  last_login_at TEXT DEFAULT NULL,
  FOREIGN KEY (employee_id) REFERENCES hr_employees(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  manager_employee_id INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS shifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  grace_minutes INTEGER NOT NULL DEFAULT 15
);

CREATE TABLE IF NOT EXISTS hr_employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  emp_code TEXT NOT NULL UNIQUE,
  biotime_code TEXT DEFAULT NULL,
  full_name_ar TEXT NOT NULL,
  full_name_en TEXT NOT NULL,
  id_number TEXT NOT NULL,
  id_missing INTEGER NOT NULL DEFAULT 0,
  nationality TEXT NOT NULL,
  nationality_ar TEXT NOT NULL,
  department_id INTEGER NOT NULL,
  shift_id INTEGER NOT NULL,
  job_title_ar TEXT NOT NULL,
  job_title_en TEXT NOT NULL,
  iqama_profession TEXT DEFAULT '',
  mobile TEXT DEFAULT '',
  note TEXT DEFAULT '',
  hire_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  iban TEXT NOT NULL,
  salary_from_sheet INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (department_id) REFERENCES departments(id),
  FOREIGN KEY (shift_id) REFERENCES shifts(id)
);

CREATE TABLE IF NOT EXISTS hr_contracts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL UNIQUE,
  contract_type TEXT NOT NULL DEFAULT 'fixed',
  qiwa_contract_no TEXT DEFAULT '',
  start_date TEXT NOT NULL,
  end_date TEXT,
  basic_salary REAL NOT NULL DEFAULT 0,
  housing_allowance REAL NOT NULL DEFAULT 0,
  transport_allowance REAL NOT NULL DEFAULT 0,
  other_allowances REAL NOT NULL DEFAULT 0,
  gosi_registered INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active',
  FOREIGN KEY (employee_id) REFERENCES hr_employees(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS hr_employee_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL,
  doc_type TEXT NOT NULL,
  doc_number TEXT NOT NULL,
  issue_date TEXT NOT NULL,
  expiry_date TEXT NOT NULL,
  r2_file_key TEXT DEFAULT '',
  FOREIGN KEY (employee_id) REFERENCES hr_employees(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS hr_attendance_logs (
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

CREATE TABLE IF NOT EXISTS biotime_punches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  biotime_id INTEGER NOT NULL UNIQUE,
  biotime_code TEXT NOT NULL,
  bio_name TEXT DEFAULT '',
  employee_id INTEGER,
  punch_time TEXT NOT NULL,
  work_date TEXT NOT NULL,
  punch_state TEXT DEFAULT '',
  terminal_alias TEXT DEFAULT '',
  synced_at TEXT NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES hr_employees(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS sync_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hr_leave_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL,
  leave_type TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  total_days INTEGER NOT NULL,
  reason_ar TEXT DEFAULT '',
  reason_en TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  approved_by_user_id INTEGER,
  approved_at TEXT,
  FOREIGN KEY (employee_id) REFERENCES hr_employees(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS hr_employee_loans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL,
  total_amount REAL NOT NULL,
  monthly_deduction REAL NOT NULL,
  remaining_balance REAL NOT NULL,
  start_month TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  FOREIGN KEY (employee_id) REFERENCES hr_employees(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS hr_payroll_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  period_month TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft',
  total_gross REAL NOT NULL DEFAULT 0,
  total_deductions REAL NOT NULL DEFAULT 0,
  total_net REAL NOT NULL DEFAULT 0,
  total_employer_gosi REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS hr_payroll_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  payroll_run_id INTEGER NOT NULL,
  employee_id INTEGER NOT NULL,
  emp_code TEXT NOT NULL,
  full_name_ar TEXT NOT NULL,
  full_name_en TEXT NOT NULL,
  id_number TEXT NOT NULL,
  nationality TEXT NOT NULL,
  iban TEXT NOT NULL,
  basic_salary REAL NOT NULL,
  housing_allowance REAL NOT NULL,
  transport_allowance REAL NOT NULL,
  other_allowances REAL NOT NULL,
  overtime_amount REAL NOT NULL DEFAULT 0,
  gosi_employee_deduction REAL NOT NULL DEFAULT 0,
  gosi_employer_contribution REAL NOT NULL DEFAULT 0,
  unpaid_leave_deduction REAL NOT NULL DEFAULT 0,
  loan_deduction REAL NOT NULL DEFAULT 0,
  total_gross REAL NOT NULL,
  total_deductions REAL NOT NULL,
  net_salary REAL NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  UNIQUE(payroll_run_id, employee_id),
  FOREIGN KEY (payroll_run_id) REFERENCES hr_payroll_runs(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS role_permissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role_key TEXT NOT NULL,
  module_key TEXT NOT NULL,
  can_view INTEGER NOT NULL DEFAULT 0,
  can_create INTEGER NOT NULL DEFAULT 0,
  can_edit INTEGER NOT NULL DEFAULT 0,
  can_approve INTEGER NOT NULL DEFAULT 0,
  can_export INTEGER NOT NULL DEFAULT 0,
  UNIQUE(role_key, module_key)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_ar TEXT NOT NULL,
  actor_en TEXT NOT NULL,
  module_key TEXT NOT NULL,
  action TEXT NOT NULL,
  summary_ar TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_hr_employees_dept ON hr_employees(department_id);
CREATE INDEX IF NOT EXISTS idx_hr_employees_shift ON hr_employees(shift_id);
CREATE INDEX IF NOT EXISTS idx_hr_employees_status ON hr_employees(status);
CREATE INDEX IF NOT EXISTS idx_hr_docs_expiry ON hr_employee_documents(expiry_date);
CREATE INDEX IF NOT EXISTS idx_hr_attendance_date ON hr_attendance_logs(work_date);
CREATE INDEX IF NOT EXISTS idx_hr_attendance_emp_date ON hr_attendance_logs(employee_id, work_date);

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
CREATE INDEX IF NOT EXISTS idx_biotime_punches_date ON biotime_punches(work_date);
CREATE INDEX IF NOT EXISTS idx_biotime_punches_code ON biotime_punches(biotime_code);
CREATE INDEX IF NOT EXISTS idx_biotime_punches_emp_date ON biotime_punches(employee_id, work_date);
CREATE INDEX IF NOT EXISTS idx_hr_payroll_items_run ON hr_payroll_items(payroll_run_id, employee_id);
CREATE INDEX IF NOT EXISTS idx_hr_leaves_status ON hr_leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_hr_leaves_dates ON hr_leave_requests(status, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(id DESC);
