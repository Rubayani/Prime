# Security & Compliance
**Prime ERP - HR Management System**

---

## Security Features

### 1. Authentication
**Password Security:**
- PBKDF2 algorithm
- 100,000 iterations
- SHA-256 hash
- 16-byte random salt

**JWT Tokens:**
- HS256 algorithm
- 12-hour expiration
- Includes: user_id, username, role

### 2. Authorization (RBAC)
**4 Roles:**
- **admin** - Full system access
- **hr_manager** - HR operations, no WPS export
- **accountant** - Payroll only
- **staff** - Read-only

**Permissions per Module:**
- can_view
- can_create
- can_edit
- can_approve
- can_export

### 3. Network Security
- HTTPS/TLS 1.3 encryption
- Cloudflare DDoS protection
- Web Application Firewall (WAF)
- Rate limiting

### 4. Data Protection
- SQL injection prevention (prepared statements)
- XSS protection
- CSRF protection
- Input validation (Zod schemas)

### 5. Audit Trail
**Logged Actions:**
- All payroll operations
- WPS exports
- Permission changes
- User account changes

**Log Details:**
- User ID
- Action type
- Timestamp
- Affected records

---

## Saudi Compliance

### GOSI (General Organization for Social Insurance)
**Registration:**
- Track GOSI registration per employee
- Store GOSI registration numbers

**Contribution Rates:**
- **Saudi Nationals:**
  - Employee: 9.75% of basic salary
  - Employer: 11.75% of basic salary
- **Non-Saudi (Expats):**
  - Employee: 0%
  - Employer: 2% of basic salary

**Wage Cap:** 45,000 SAR maximum for GOSI calculation

**Monthly Reporting:**
- System calculates employee and employer shares
- Export data for GOSI portal submission

---

### WPS (Wage Protection System)
**Requirements:**
- All employees must have valid Saudi IBAN
- Monthly salary payment through banks
- Upload salary file to Mudad portal
- Payment within 7 days of due date

**WPS File Format:**
- CSV with UTF-8 BOM encoding
- Employee code, name, national ID
- Bank code and IBAN
- Salary breakdown
- Payment reference

**Supported Banks:**
- Al Rajhi Bank
- Saudi National Bank (SNB)
- Other major Saudi banks

---

### Qiwa Platform
**Integration Ready:**
- Store Qiwa contract numbers
- Track contract types (fixed-term, unlimited)
- Probation period tracking
- Annual leave entitlement

**Future Integration:**
- API connection to Qiwa
- Automatic contract validation
- Real-time status updates

---

### Nitaqat (Saudization)
**Tracking:**
- Employee nationality
- Saudi vs Non-Saudi classification
- National ID vs Iqama distinction

**Reporting:**
- Saudi employee count
- Non-Saudi employee count
- Nationality distribution
- Saudization percentage

---

### Labor Law Compliance

**Contract Requirements:**
- Written employment contracts
- Probation period (default: 90 days)
- Annual leave entitlement (minimum: 21 days)
- End date for fixed-term contracts

**Leave Types:**
- Annual leave (paid)
- Sick leave (with medical certificate)
- Emergency leave
- Unpaid leave

**Working Hours:**
- Standard: 8 hours/day, 240 hours/month
- Overtime: Time × 1.5

**End of Service Benefits (EOSB):**
- Based on service duration
- Contract type consideration
- Termination reason impact

---

## Data Retention

**Legal Requirements:**

| Data Type | Retention Period | Reason |
|-----------|-----------------|---------|
| Payroll records | 10 years | Tax & audit law |
| Employee records (terminated) | 10 years | Labor law |
| Audit logs | 7 years | Compliance |
| Attendance logs | 5 years | Reference |
| Leave requests | 5 years | Reference |
| Active employees | Indefinite | Operational |

---

## Privacy & Data Protection

**PII Protection:**
- Saudi ID/Iqama numbers
- IBAN bank accounts
- Contact information
- Salary information

**Access Control:**
- Role-based permissions
- Module-level restrictions
- Audit logging

**Data Export:**
- Only authorized users (can_export permission)
- Logged in audit trail
- CSV/Excel format

---

## Backup & Disaster Recovery

**Automated Backups:**
- Daily full database backup
- 30-day retention
- Stored in separate region

**Recovery:**
- Point-in-time recovery available
- RTO (Recovery Time): 1 hour
- RPO (Recovery Point): 24 hours

---

## Security Best Practices

**For Administrators:**
1. Use strong passwords (12+ characters)
2. Change default admin password
3. Create separate user accounts (don't share admin)
4. Review audit logs monthly
5. Keep user accounts updated

**For Users:**
1. Don't share login credentials
2. Log out after use
3. Report suspicious activity
4. Keep browser updated

**For System:**
1. Regular security updates (Cloudflare automatic)
2. Monitor error rates
3. Review permission changes
4. Test backups quarterly

---

**Last Updated:** December 13, 2026
