# Requirements Overview
**Prime ERP - HR Management System**

---

## Purpose
Saudi Arabian HR & Payroll system with GOSI, WPS, and Qiwa compliance.

---

## Core Features

### 1. Employee Management
- Employee profiles with Saudi ID/Iqama (10-digit validation)
- Department assignment
- Status tracking (active/inactive/terminated)
- Saudi IBAN validation (SA + 24 chars)

### 2. Contract Management
- Contract types: Fixed-term, Unlimited
- Salary components: Basic + Housing + Transport + Other
- Qiwa contract numbers
- GOSI registration tracking
- **GOSI Rates:**
  - Saudi: 9.75% employee, 11.75% employer
  - Non-Saudi: 0% employee, 2% employer

### 3. Document Tracking
- Document types: Iqama, Passport, Medical Insurance, Work Permit
- Expiry alerts (60-day warning)
- R2 file storage for PDFs

### 4. Attendance & Overtime
- Daily check-in/check-out
- Overtime calculation: `(minutes ÷ 60) × (basic ÷ 240) × 1.5`
- Late minutes and absence tracking

### 5. Leave Management
- Types: Annual, Sick, Unpaid, Emergency
- Approval workflow
- Unpaid leave salary deduction

### 6. Loans & Advances
- Salary advance tracking
- Monthly installment deduction
- Balance tracking

### 7. Payroll & WPS
- Monthly payroll generation with GOSI
- Overtime, leave, loan deductions
- WPS CSV export (Al Rajhi, SNB format)
- Three-stage workflow: Draft → Approved → Paid

### 8. Access Control
- Roles: admin, hr_manager, accountant, staff
- Module-level permissions
- Audit logging

---

## Technical Requirements

### Performance
- API response < 500ms
- Support 10,000+ employees
- Bootstrap endpoint for fast initial load

### Security
- PBKDF2 password hashing (100k iterations)
- JWT authentication (12-hour expiry)
- Role-based access control
- HTTPS encryption

### Compatibility
- Modern browsers (Chrome, Firefox, Safari, Edge)
- Electron desktop app
- Arabic RTL interface

---

## Compliance
- Saudi labor law
- GOSI regulations
- WPS format standards
- 10-year data retention for payroll

---

**Last Updated:** December 13, 2026
