// Strict server-side input validation helpers

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH_RE = /^\d{4}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const SAUDI_ID_RE = /^[12]\d{9}$/;
const SAUDI_IBAN_RE = /^SA[A-Z0-9]{22}$/i;
const USERNAME_RE = /^[a-zA-Z0-9._-]{3,32}$/;

const DOC_TYPES = new Set(['iqama', 'national_id', 'passport', 'medical_insurance', 'work_permit']);
const LEAVE_TYPES = new Set(['annual', 'sick', 'unpaid', 'emergency']);
const LEAVE_DECISIONS = new Set(['approved', 'rejected']);
const ATT_STATUSES = new Set(['present', 'late', 'absent']);
const CONTRACT_TYPES = new Set(['fixed', 'unlimited']);
const ROLE_KEY_RE = /^[a-z][a-z0-9_]{1,31}$/;
const EMP_STATUSES = new Set(['active', 'inactive', 'terminated']);
const MODULES = ['hr_employees', 'hr_docs', 'hr_attendance', 'hr_leaves', 'hr_loans', 'hr_payroll', 'admin_settings'];

function str(v, maxLen = 200) {
  return String(v ?? '').trim().slice(0, maxLen);
}

function num(v, min, max, fallback = NaN) {
  if (v === '' || v === null || v === undefined) return fallback;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) return NaN;
  return n;
}

export function validateUserCreate(p) {
  const username = str(p.username, 32).toLowerCase();
  const full_name_ar = str(p.full_name_ar || p.full_name, 120);
  const full_name_en = str(p.full_name_en || full_name_ar, 120);
  const password = String(p.password ?? '');
  const role_key = str(p.role_key || 'staff', 32).toLowerCase();

  if (!USERNAME_RE.test(username)) return { error: 'Username must be 3-32 characters (letters, numbers, ., _, -)' };
  if (full_name_ar.length < 2) return { error: 'Full name is required (min 2 chars)' };
  if (password.length < 4 || password.length > 128) return { error: 'Password must be 4-128 characters' };
  if (!ROLE_KEY_RE.test(role_key)) return { error: 'Invalid role key' };

  return { value: { username, full_name_ar, full_name_en, password, role_key } };
}

export function validateEmployeeUpdate(p) {
  const full_name_ar = str(p.full_name_ar, 120);
  const full_name_en = str(p.full_name_en || full_name_ar, 120);
  const id_number = str(p.id_number || '', 10);
  const iban = str(p.iban || '', 24).toUpperCase();
  const nationality = str(p.nationality || 'Saudi', 40);
  const nationality_ar = str(p.nationality_ar || (nationality === 'Saudi' ? 'سعودي' : nationality), 40);
  const job_title_ar = str(p.job_title_ar || 'موظف', 100);
  const job_title_en = str(p.job_title_en || job_title_ar, 100);
  const iqama_profession = str(p.iqama_profession || '', 100);
  const mobile = str(p.mobile || '', 20);
  const note = str(p.note || '', 300);
  const status = str(p.status || 'active', 20);
  const contract_type = str(p.contract_type || 'fixed', 20);
  const qiwa_contract_no = str(p.qiwa_contract_no || '', 40);
  const department_id = num(p.department_id, 1, 100000);
  const shift_id = num(p.shift_id, 1, 100000);
  const basic_salary = num(p.basic_salary, 0, 500000);
  const housing_allowance = num(p.housing_allowance ?? 0, 0, 200000, 0);
  const transport_allowance = num(p.transport_allowance ?? 0, 0, 100000, 0);
  const other_allowances = num(p.other_allowances ?? 0, 0, 200000, 0);
  const hire_date = str(p.hire_date || '', 10);
  const biotime_code = p.biotime_code !== undefined ? str(p.biotime_code, 32) : undefined;

  if (full_name_ar.length < 2) return { error: 'Arabic full name is required' };
  if (id_number && !SAUDI_ID_RE.test(id_number)) return { error: 'Saudi ID/Iqama must be 10 digits starting with 1 or 2' };
  if (iban && !SAUDI_IBAN_RE.test(iban)) return { error: 'IBAN must start with SA followed by 22 alphanumeric characters' };
  if (!EMP_STATUSES.has(status)) return { error: 'Invalid status' };
  if (!CONTRACT_TYPES.has(contract_type)) return { error: 'Invalid contract type' };
  if (hire_date && !ISO_DATE_RE.test(hire_date)) return { error: 'Invalid hire_date (expected YYYY-MM-DD)' };
  if (Number.isNaN(department_id) || Number.isNaN(shift_id)) return { error: 'Invalid department_id or shift_id' };
  if ([basic_salary, housing_allowance, transport_allowance, other_allowances].some(Number.isNaN)) {
    return { error: 'Invalid salary or allowance amount' };
  }

  return {
    value: {
      full_name_ar,
      full_name_en,
      id_number,
      iban,
      nationality,
      nationality_ar,
      job_title_ar,
      job_title_en,
      iqama_profession,
      mobile,
      note,
      status,
      contract_type,
      qiwa_contract_no,
      department_id,
      shift_id,
      basic_salary,
      housing_allowance,
      transport_allowance,
      other_allowances,
      hire_date,
      biotime_code,
    },
  };
}

export function validateRbacPayload(p) {
  const role_key = str(p.role_key || '', 32).toLowerCase();
  if (!ROLE_KEY_RE.test(role_key) || role_key === 'admin') {
    return { error: 'Role key must be 2-32 lowercase letters/numbers/underscores (and not admin)' };
  }
  const perms = Array.isArray(p.permissions) ? p.permissions : [];
  const validMods = new Set(MODULES);
  const normalized = MODULES.map((mod) => {
    const found = perms.find((x) => x && x.module_key === mod) || {};
    return {
      module_key: mod,
      can_view: found.can_view ? 1 : 0,
      can_create: found.can_create ? 1 : 0,
      can_edit: found.can_edit ? 1 : 0,
      can_approve: found.can_approve ? 1 : 0,
      can_export: found.can_export ? 1 : 0,
    };
  });
  for (const x of perms) {
    if (x && x.module_key && !validMods.has(x.module_key)) {
      return { error: `Unknown module: ${x.module_key}` };
    }
  }
  return { value: { role_key, permissions: normalized } };
}

export function validateEmployeeCreate(p) {
  const full_name_ar = str(p.full_name_ar, 120);
  const full_name_en = str(p.full_name_en || full_name_ar, 120);
  const id_number = str(p.id_number, 10);
  const iban = str(p.iban, 24).toUpperCase();
  const nationality = str(p.nationality || 'Saudi', 40);
  const job_title_ar = str(p.job_title_ar || 'موظف', 100);
  const job_title_en = str(p.job_title_en || job_title_ar, 100);
  const contract_type = str(p.contract_type || 'fixed', 20);
  const department_id = num(p.department_id, 1, 100000);
  const shift_id = num(p.shift_id ?? 1, 1, 100000);
  const basic_salary = num(p.basic_salary, 0, 500000);
  const housing_allowance = num(p.housing_allowance ?? 0, 0, 200000, 0);
  const transport_allowance = num(p.transport_allowance ?? 0, 0, 100000, 0);
  const other_allowances = num(p.other_allowances ?? 0, 0, 200000, 0);
  const hire_date = str(p.hire_date || new Date().toISOString().slice(0, 10), 10);
  const mobile = str(p.mobile || '', 20);
  const biotime_code = str(p.biotime_code || '', 32);

  if (full_name_ar.length < 2) return { error: 'Arabic full name is required' };
  if (!SAUDI_ID_RE.test(id_number)) return { error: 'Saudi ID/Iqama must be 10 digits starting with 1 or 2' };
  if (!SAUDI_IBAN_RE.test(iban)) return { error: 'IBAN must start with SA followed by 22 alphanumeric characters' };
  if (!CONTRACT_TYPES.has(contract_type)) return { error: 'Invalid contract type' };
  if (!ISO_DATE_RE.test(hire_date)) return { error: 'Invalid hire_date (expected YYYY-MM-DD)' };
  if (Number.isNaN(department_id) || Number.isNaN(shift_id)) return { error: 'Invalid department_id or shift_id' };
  if ([basic_salary, housing_allowance, transport_allowance, other_allowances].some(Number.isNaN)) {
    return { error: 'Invalid salary or allowance amount' };
  }

  return {
    value: {
      full_name_ar,
      full_name_en,
      id_number,
      iban,
      nationality,
      job_title_ar,
      job_title_en,
      contract_type,
      department_id,
      shift_id,
      basic_salary,
      housing_allowance,
      transport_allowance,
      other_allowances,
      hire_date,
      mobile,
      biotime_code,
      emp_code: str(p.emp_code || '', 32),
      qiwa_contract_no: str(p.qiwa_contract_no || '', 40),
    },
  };
}

export function validateShiftPayload(p) {
  const name_ar = str(p.name_ar, 80);
  const name_en = str(p.name_en || name_ar, 80);
  const start_time = str(p.start_time, 5);
  const end_time = str(p.end_time, 5);
  const grace_minutes = num(p.grace_minutes ?? 0, 0, 120, 0);

  if (name_ar.length < 1) return { error: 'Shift Arabic name is required' };
  if (!TIME_RE.test(start_time) || !TIME_RE.test(end_time)) return { error: 'Start and end times must be HH:MM (24h)' };
  if (Number.isNaN(grace_minutes)) return { error: 'Grace minutes must be 0-120' };

  return { value: { name_ar, name_en, start_time, end_time, grace_minutes: Math.round(grace_minutes) } };
}

export function validateDocumentPayload(p) {
  const employee_id = num(p.employee_id, 1, 1000000);
  const doc_type = str(p.doc_type, 32);
  const doc_number = str(p.doc_number, 60);
  const issue_date = str(p.issue_date, 10);
  const expiry_date = str(p.expiry_date, 10);

  if (Number.isNaN(employee_id)) return { error: 'Valid employee_id is required' };
  if (!DOC_TYPES.has(doc_type)) return { error: 'Invalid document type' };
  if (doc_number.length < 1) return { error: 'Document number is required' };
  if (!ISO_DATE_RE.test(issue_date) || !ISO_DATE_RE.test(expiry_date)) return { error: 'Dates must be YYYY-MM-DD' };

  return { value: { employee_id, doc_type, doc_number, issue_date, expiry_date } };
}

export function validateAttendancePayload(p) {
  const employee_id = num(p.employee_id, 1, 1000000);
  const work_date = str(p.work_date, 10);
  const status = str(p.status || 'present', 16);
  const check_in = str(p.check_in || '--:--', 5);
  const check_out = str(p.check_out || '--:--', 5);
  const late_minutes = num(p.late_minutes ?? 0, 0, 1440, 0);
  const overtime_minutes = num(p.overtime_minutes ?? 0, 0, 1440, 0);

  if (Number.isNaN(employee_id)) return { error: 'Valid employee_id is required' };
  if (!ISO_DATE_RE.test(work_date)) return { error: 'work_date must be YYYY-MM-DD' };
  if (!ATT_STATUSES.has(status)) return { error: 'Invalid attendance status' };
  if ((check_in !== '--:--' && !TIME_RE.test(check_in)) || (check_out !== '--:--' && !TIME_RE.test(check_out))) {
    return { error: 'Check-in/out must be HH:MM or --:--' };
  }
  if (Number.isNaN(late_minutes) || Number.isNaN(overtime_minutes)) return { error: 'Invalid late/overtime minutes' };

  return {
    value: {
      employee_id,
      work_date,
      status,
      check_in,
      check_out,
      late_minutes: Math.round(late_minutes),
      overtime_minutes: Math.round(overtime_minutes),
    },
  };
}

export function validateLeavePayload(p) {
  const employee_id = num(p.employee_id, 1, 1000000);
  const leave_type = str(p.leave_type, 20);
  const start_date = str(p.start_date, 10);
  const end_date = str(p.end_date, 10);
  const total_days = num(p.total_days, 1, 365);
  const reason = str(p.reason || '', 300);

  if (Number.isNaN(employee_id)) return { error: 'Valid employee_id is required' };
  if (!LEAVE_TYPES.has(leave_type)) return { error: 'Invalid leave type' };
  if (!ISO_DATE_RE.test(start_date) || !ISO_DATE_RE.test(end_date) || end_date < start_date) {
    return { error: 'Valid start_date and end_date (end >= start) required' };
  }
  if (Number.isNaN(total_days)) return { error: 'total_days must be 1-365' };

  return { value: { employee_id, leave_type, start_date, end_date, total_days: Math.round(total_days), reason } };
}

export function validateLeaveDecision(p) {
  const status = str(p.status, 20);
  if (!LEAVE_DECISIONS.has(status)) return { error: 'Status must be approved or rejected' };
  return { value: { status } };
}

export function validateLoanPayload(p) {
  const employee_id = num(p.employee_id, 1, 1000000);
  const total_amount = num(p.total_amount, 1, 500000);
  const monthly_deduction = num(p.monthly_deduction, 1, 500000);
  const start_month = str(p.start_month || new Date().toISOString().slice(0, 7), 7);

  if (Number.isNaN(employee_id)) return { error: 'Valid employee_id is required' };
  if (Number.isNaN(total_amount) || Number.isNaN(monthly_deduction)) return { error: 'Valid loan amounts required' };
  if (monthly_deduction > total_amount) return { error: 'Monthly deduction cannot exceed total loan amount' };
  if (!ISO_MONTH_RE.test(start_month)) return { error: 'start_month must be YYYY-MM' };

  return { value: { employee_id, total_amount, monthly_deduction, start_month } };
}
