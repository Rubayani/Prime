# Database Schema
**Prime ERP - HR Management System**

---

## Database: Cloudflare D1 (SQLite)

---

## Tables (12 Total)

### Core System (4 tables)

**1. departments**
```sql
id, name_ar, name_en, manager_employee_id, is_active
```

**2. users**
```sql
id, employee_id, username, password_hash, role_key, is_active
```
- Password: PBKDF2 (100k iterations, SHA-256)
- Roles: admin, hr_manager, accountant, staff

**3. role_permissions**
```sql
role_key, module_key, can_view, can_create, can_edit, can_approve, can_export
```

**4. audit_logs**
```sql
id, user_id, module_key, action, record_id, summary, created_at
```
- Immutable (no updates/deletes)

---

### HR Module (6 tables)

**5. hr_employees**
```sql
id, emp_code, full_name_ar, full_name_en, id_number, nationality,
department_id, job_title_ar, hire_date, status, iban
```
- **id_number:** 10 digits, starts with 1 (Saudi) or 2 (Iqama)
- **iban:** SA + 24 characters

**6. hr_contracts**
```sql
id, employee_id, contract_type, qiwa_contract_no, start_date, end_date,
basic_salary, housing_allowance, transport_allowance, other_allowances,
gosi_registered, status
```
- One active contract per employee

**7. hr_employee_documents**
```sql
id, employee_id, doc_type, doc_number, issue_date, expiry_date, r2_file_key
```
- Types: iqama, national_id, passport, medical_insurance, work_permit

**8. hr_attendance_logs**
```sql
id, employee_id, work_date, check_in, check_out, status,
late_minutes, overtime_minutes, source
```
- UNIQUE(employee_id, work_date)

**9. hr_leave_requests**
```sql
id, employee_id, leave_type, start_date, end_date, total_days,
reason, status, approved_by_user_id, approved_at
```
- Types: annual, sick, unpaid, emergency

**10. hr_employee_loans**
```sql
id, employee_id, total_amount, monthly_deduction, remaining_balance,
start_month, status
```

---

### Payroll Module (2 tables)

**11. hr_payroll_runs**
```sql
id, period_month, status, total_gross, total_deductions, total_net,
created_by_user_id, approved_by_user_id
```
- Status: draft, approved, paid
- One run per month

**12. hr_payroll_items**
```sql
id, payroll_run_id, employee_id,
basic_salary, housing_allowance, transport_allowance, other_allowances,
overtime_amount, gosi_employee_deduction, gosi_employer_contribution,
unpaid_leave_deduction, absence_late_deduction, loan_deduction,
other_deductions, net_salary, iban, payment_status
```
- UNIQUE(payroll_run_id, employee_id)

---

## Relationships

```
departments → hr_employees → hr_contracts
                           → hr_documents
                           → hr_attendance_logs
                           → hr_leave_requests
                           → hr_employee_loans
                           → hr_payroll_items

users → audit_logs
users → hr_leave_requests (approver)
users → hr_payroll_runs (creator/approver)

hr_payroll_runs → hr_payroll_items
```

---

## Key Indexes

```sql
-- Employee queries
CREATE INDEX idx_hr_employees_dept ON hr_employees(department_id);
CREATE INDEX idx_hr_employees_status ON hr_employees(status);

-- Document alerts
CREATE INDEX idx_hr_docs_expiry ON hr_employee_documents(expiry_date);

-- Attendance reports
CREATE INDEX idx_hr_attendance_date ON hr_attendance_logs(work_date);

-- Leave tracking
CREATE INDEX idx_hr_leaves_status ON hr_leave_requests(status);

-- Audit queries
CREATE INDEX idx_audit_logs_module ON audit_logs(module_key, created_at);
```

---

## Data Validation

### Saudi ID/Iqama
- Format: 10 digits
- First digit: 1 (Saudi) or 2 (Non-Saudi)
- Example: `1234567890`

### Saudi IBAN
- Format: SA + 2 digits + 20 alphanumeric
- Example: `SA0380000000608010167519`

### Status Values
- Employee: active, inactive, terminated
- Contract: active, expired, renewed
- Leave: pending, approved, rejected
- Payroll: draft, approved, paid
- Loan: active, completed

---

## Backup & Retention

**Retention:**
- Active employees: Indefinite
- Terminated: 10 years
- Payroll: 10 years
- Audit logs: 7 years

**Backups:**
- Daily automated backups
- 30-day retention
- Point-in-time recovery

---

## Migration Files

**0001_init.sql** - Create all tables  
**0002_seed_auth.sql** - Seed permissions and default department

```bash
npx wrangler d1 migrations apply DB_NAME
```

---

**Last Updated:** December 13, 2026
