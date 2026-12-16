# Business Processes
**Prime ERP - HR Management System**

---

## 1. Employee Onboarding

**Steps:**
1. Create employee record with Saudi ID/Iqama
2. System creates active contract automatically
3. Upload required documents (Iqama, Passport, Medical Insurance)
4. Assign to department
5. Create user account (optional)

**Data Required:**
- Full name (Arabic)
- Saudi ID/Iqama (10 digits)
- Nationality
- Job title
- Hire date
- IBAN for salary
- Basic salary + allowances

---

## 2. Contract Management

### New Contract
- Created automatically with employee
- Choose: Fixed-term (with end date) or Unlimited
- Enter Qiwa contract number
- Set GOSI registration status

### Contract Renewal
- Use "Renew Contract" action
- Update end date
- Contract remains active

### GOSI Calculation
**Saudi Employee:**
- Employee pays: 9.75% of basic salary
- Employer pays: 11.75% of basic salary

**Non-Saudi Employee:**
- Employee pays: 0%
- Employer pays: 2% of basic salary

---

## 3. Daily Attendance

**Manual Entry:**
1. Select employee and date
2. Enter check-in and check-out times
3. Enter overtime hours (if any)
4. System calculates overtime pay

**Overtime Formula:**
```
Overtime Pay = (OT Hours × Basic Salary ÷ 240) × 1.5
(240 = 8 hours × 30 days per month)
```

---

## 4. Leave Request Workflow

**Employee/HR submits:**
1. Choose leave type (Annual, Sick, Unpaid, Emergency)
2. Select start and end dates
3. System calculates total days
4. Status: Pending

**Manager approves:**
1. Review request
2. Approve or reject
3. System records approval timestamp

**Payroll impact:**
- Unpaid leave: Deducted from salary
- Other leaves: No deduction

---

## 5. Salary Advance (Loan)

**Create Loan:**
1. Enter total amount
2. Set monthly installment
3. Choose start month
4. Status: Active

**Payroll Integration:**
- System automatically deducts installment each month
- Updates remaining balance
- When balance = 0, status becomes Completed

---

## 6. Monthly Payroll Process

### Step 1: Generate Payroll
1. Select month (e.g., 2026-12)
2. System calculates for all active employees:
   - Gross salary (Basic + Allowances)
   - Overtime earnings
   - GOSI deductions
   - Unpaid leave deductions
   - Absence deductions
   - Loan installments
   - Net salary
3. Status: Draft

### Step 2: Review & Edit
- Review all employee payslips
- Make manual adjustments if needed
- Verify totals

### Step 3: Approve
- Click "Approve Payroll"
- System updates loan balances
- Status: Approved (locked)

### Step 4: Export WPS
- Download WPS CSV file
- Upload to bank portal (Al Rajhi, SNB, etc.)
- Or upload to Mudad portal
- Mark status as Paid

---

## 7. Document Expiry Alerts

**System automatically:**
- Checks all document expiry dates
- Shows alert if expiring within 60 days
- Dashboard displays count of expiring documents

**HR action:**
- Review expiring documents
- Contact employees
- Upload renewed documents

---

## 8. WPS Compliance

**Monthly Requirement:**
- Generate payroll
- Approve payroll
- Export WPS CSV
- Upload to Mudad before deadline

**WPS File Contains:**
- Employee code, name, national ID
- Bank code and IBAN
- Net salary amount
- Payment reference

---

## 9. GOSI Reporting

**Monthly:**
- Run approved payroll
- Note employee and employer GOSI amounts
- Submit to GOSI portal separately

**Data Available:**
- Total employee contributions
- Total employer contributions
- Per-employee breakdown

---

## 10. Employee Termination

**Process:**
1. Update employee status to "Terminated"
2. Set termination date
3. Calculate End of Service Benefits (EOSB)
4. Process final payroll
5. Archive documents
6. Keep records for 10 years

---

## 11. Audit & Compliance

**System logs:**
- All payroll operations
- WPS exports
- Permission changes
- User logins

**Retention:**
- Audit logs: 7 years
- Payroll records: 10 years
- Employee records: 10 years after termination

---

**Last Updated:** December 13, 2026
