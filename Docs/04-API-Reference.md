# API Reference
**Prime ERP - HR Management System**

**Base URL:** `/api`  
**Auth:** JWT Bearer Token (12-hour expiry)

---

## Authentication

### POST /api/auth/setup
**Purpose:** Create first admin user (one-time only)

**Request:**
```json
{
  "username": "admin",
  "full_name": "System Admin",
  "email": "admin@company.com",
  "password": "SecurePassword123"
}
```

**Response:** `201 Created`

---

### POST /api/auth/login
**Purpose:** User login

**Request:**
```json
{
  "username": "admin",
  "password": "SecurePassword123"
}
```

**Response:**
```json
{
  "token": "eyJhbGc...",
  "user": { "id": 1, "username": "admin", "role_key": "admin" },
  "permissions": [...]
}
```

---

### GET /api/auth/me
**Purpose:** Get current user info  
**Auth:** Required

---

## HR Operations

### GET /api/hr/bootstrap
**Purpose:** Load all HR data in one request  
**Auth:** Required  
**Permission:** `hr_employees.can_view`

**Returns:**
- employees (with contracts)
- documents
- attendance (last 200 records)
- leaves
- loans
- payroll runs
- departments

---

### GET /api/hr/employees
**Purpose:** List all employees  
**Auth:** Required  
**Permission:** `hr_employees.can_view`

---

### POST /api/hr/employees
**Purpose:** Create employee with contract  
**Auth:** Required  
**Permission:** `hr_employees.can_create`

**Request:**
```json
{
  "emp_code": "EMP-001",
  "full_name_ar": "محمد أحمد",
  "id_number": "1234567890",
  "nationality": "Saudi",
  "mobile": "0501234567",
  "job_title_ar": "موظف",
  "hire_date": "2026-01-01",
  "iban": "SA0380000000608010167519",
  "basic_salary": 5000,
  "housing_allowance": 2000
}
```

**Validation:**
- `id_number`: 10 digits, starts with 1 or 2
- `iban`: SA + 22 characters

---

### PATCH /api/hr/employees/:id
**Purpose:** Update employee and contract  
**Auth:** Required  
**Permission:** `hr_employees.can_edit`

---

### POST /api/hr/employees/:id/documents
**Purpose:** Add document (Iqama, Passport, etc.)  
**Auth:** Required  
**Permission:** `hr_docs.can_create`

**Request:**
```json
{
  "doc_type": "iqama",
  "doc_number": "2123456789",
  "expiry_date": "2027-12-31"
}
```

---

## Attendance

### GET /api/hr/attendance
**Purpose:** List attendance records  
**Auth:** Required  
**Permission:** `hr_attendance.can_view`

---

### POST /api/hr/attendance
**Purpose:** Log attendance (upsert)  
**Auth:** Required  
**Permission:** `hr_attendance.can_create`

**Request:**
```json
{
  "employee_id": 1,
  "work_date": "2026-12-13",
  "check_in": "08:00",
  "check_out": "17:00",
  "overtime_hours": 2
}
```

---

## Leave Management

### GET /api/hr/leaves
**Purpose:** List leave requests  
**Auth:** Required  
**Permission:** `hr_leaves.can_view`

---

### POST /api/hr/leaves
**Purpose:** Create leave request  
**Auth:** Required  
**Permission:** `hr_leaves.can_create`

**Request:**
```json
{
  "employee_id": 1,
  "leave_type": "annual",
  "start_date": "2026-12-20",
  "end_date": "2026-12-24",
  "total_days": 5,
  "reason": "Personal travel"
}
```

---

### PATCH /api/hr/leaves/:id/status
**Purpose:** Approve/reject leave  
**Auth:** Required  
**Permission:** `hr_leaves.can_approve`

**Request:**
```json
{
  "status": "approved"
}
```

---

## Loans

### GET /api/hr/loans
**Purpose:** List employee loans  
**Auth:** Required  
**Permission:** `hr_payroll.can_view`

---

### POST /api/hr/loans
**Purpose:** Create loan/advance  
**Auth:** Required  
**Permission:** `hr_payroll.can_create`

**Request:**
```json
{
  "employee_id": 1,
  "total_amount": 10000,
  "monthly_deduction": 1000,
  "start_month": "2026-12"
}
```

---

## Payroll

### GET /api/hr/payroll/runs
**Purpose:** List payroll runs  
**Auth:** Required  
**Permission:** `hr_payroll.can_view`

---

### POST /api/hr/payroll/runs/generate
**Purpose:** Generate monthly payroll  
**Auth:** Required  
**Permission:** `hr_payroll.can_create`

**Request:**
```json
{
  "period_month": "2026-12"
}
```

**Calculation Logic:**
1. **Gross:** Basic + Housing + Transport + Other + Overtime
2. **Overtime:** `(overtime_minutes / 60) × (basic / 240) × 1.5`
3. **GOSI (Saudi):** Employee 9.75%, Employer 11.75% of basic
4. **GOSI (Non-Saudi):** Employee 0%, Employer 2% of basic
5. **Deductions:** GOSI + Unpaid Leave + Absences + Loans
6. **Net:** Gross - Deductions

---

### GET /api/hr/payroll/runs/:id
**Purpose:** Get payroll details with all employees  
**Auth:** Required  
**Permission:** `hr_payroll.can_view`

---

### POST /api/hr/payroll/runs/:id/approve
**Purpose:** Approve payroll and update loan balances  
**Auth:** Required  
**Permission:** `hr_payroll.can_approve`

---

### GET /api/hr/payroll/runs/:id/export-wps
**Purpose:** Export WPS CSV for Saudi banks  
**Auth:** Required  
**Permission:** `hr_payroll.can_export`

**Returns:** CSV file with UTF-8 BOM for Arabic support

---

## Permissions

**Roles:**
- `admin` - Full access
- `hr_manager` - HR operations (no payroll export)
- `accountant` - Payroll only
- `staff` - Read-only

**Modules:**
- `hr_employees`, `hr_contracts`, `hr_docs`, `hr_attendance`
- `hr_leaves`, `hr_payroll`, `core_settings`

**Actions per module:**
- `can_view`, `can_create`, `can_edit`, `can_approve`, `can_export`

---

## Error Responses

All errors return:
```json
{
  "error": "Error message in Arabic or English"
}
```

**Status Codes:**
- `400` - Bad request (validation error)
- `401` - Unauthorized (invalid/missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not found

---

**Last Updated:** December 13, 2026
