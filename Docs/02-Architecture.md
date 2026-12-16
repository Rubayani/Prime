# System Architecture
**Prime ERP - HR Management System**

---

## Overview

```
Client (Browser/Desktop)
        ↓ HTTPS
Cloudflare Pages (UI)
        ↓
Cloudflare Workers (API)
        ↓
Cloudflare D1 (Database) + R2 (Files)
```

---

## Technology Stack

### Frontend
- **Framework:** Vanilla JavaScript (no build step)
- **Styling:** Tailwind CSS 4.3.5
- **Language:** Arabic (RTL)
- **Excel:** SheetJS for import/export

### Backend
- **Runtime:** Cloudflare Workers (Edge computing)
- **Framework:** Hono.js 5.0.1
- **Language:** TypeScript 5.5.2
- **Auth:** JWT tokens
- **Testing:** Vitest 5.0.3

### Database & Storage
- **Database:** Cloudflare D1 (SQLite)
- **Files:** Cloudflare R2 (Documents, PDFs)
- **Cache:** Cloudflare KV (Optional)

---

## Architecture Layers

### 1. Frontend (SPA)
```
index.html
  ├── Router (hash-based)
  ├── API Client (api.js)
  ├── UI Components (modals, tables, forms)
  └── State Manager (localStorage + memory)
```

### 2. Backend (Hono.js)
```
Cloudflare Worker
  ├── Middleware (CORS, JWT, Permissions)
  ├── Routes (Auth, HR, Payroll, Admin)
  ├── Business Logic (GOSI calc, WPS export)
  └── Data Access (SQL queries)
```

### 3. Database (D1)
**12 Tables:**
- Core: departments, users, role_permissions, audit_logs
- HR: employees, contracts, documents, attendance, leaves, loans
- Payroll: payroll_runs, payroll_items

---

## Key Design Patterns

### Bootstrap Endpoint
Single API call loads all data (replaces 10+ requests):
```
GET /api/hr/bootstrap
→ Returns: employees, documents, attendance, leaves, loans, runs, departments
```

### RBAC Security
```
JWT Token → User Role → Permissions Matrix → Allow/Deny
```

### WPS Export
```
Payroll Data → CSV Format → UTF-8 BOM → Download
```

---

## Deployment

### Development
```bash
npx wrangler dev  # localhost:8787
```

### Production
```bash
npx wrangler deploy  # Global edge network
```

**Features:**
- 200+ edge locations worldwide
- Zero cold starts
- 99.99% uptime
- Auto-scaling

---

## Performance Optimizations
- Edge computing (< 50ms latency)
- Batch SQL queries
- Client-side caching
- Database indexes on frequently queried fields

---

## Security Layers
1. **Network:** HTTPS, DDoS protection, WAF
2. **Auth:** JWT, PBKDF2 passwords
3. **Authorization:** RBAC per module
4. **Data:** SQL injection prevention, XSS protection
5. **Audit:** Immutable logs for all critical operations

---

**Last Updated:** December 13, 2026
