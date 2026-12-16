# Prime ERP — Bilingual RTL SPA Mockups Design

**Date:** 2026-12-16  
**Status:** Approved

## Intent & Why
Build an interactive, clickable SPA mockup of **Prime ERP (Saudi HR & Payroll Management System)** before implementing the Cloudflare Workers / Hono / D1 backend. This validates the UI/UX, bilingual Arabic/English experience in fixed RTL layout, role-based access views, and Saudi compliance workflows (GOSI, WPS, Qiwa, Nitaqat) with realistic sample data.

## Goals
- Zero-build-step Vanilla JS SPA with hash-based routing (`#/login`, `#/dashboard`, `#/employees`, `#/documents`, `#/attendance`, `#/leaves`, `#/loans`, `#/payroll`, `#/settings`).
- Bilingual **Arabic + English** UI toggle (`AR | EN`) while keeping `dir="rtl"` fixed at all times.
- Role switcher in the top bar (`admin`, `hr_manager`, `accountant`, `staff`) to preview RBAC permissions across views.
- Mock API client (`src/api.js`) mirroring `Docs/04-API-Reference.md` so it can be swapped for live `fetch` calls later.
- Interactive workflows: adding employees, validating Saudi ID/Iqama & IBAN, viewing GOSI/contract details, approving/rejecting leaves, calculating overtime, advancing payroll (`Draft → Approved → Paid`), and previewing WPS CSV export.

## Non-Goals (Mockup Phase)
- No Cloudflare Workers, D1, R2, or live backend persistence (state lives in memory/`localStorage` for the session).
- No real file upload to R2 or real cryptographic PBKDF2/JWT signing.

## Approaches Considered
1. **Static HTML wireframes per screen** — Fast to sketch, but cannot test navigation, RBAC, or payroll/GOSI calculations.
2. **Clickable Vanilla JS SPA with mock `api.js` (Selected)** — Matches `Docs/02-Architecture.md` directly, allows testing all 8 modules and bilingual RTL behavior in a real browser, and transitions cleanly into the production frontend.

## Architecture & File Structure
- `index.html`: App shell (`dir="rtl"`, Tailwind CSS v4 browser CDN, Cairo + Inter fonts).
- `src/app.js`: Hash router, auth/role guards, view mounting.
- `src/state.js`: Reactive state (`lang`, `role`, `user`, `data`, `toast`).
- `src/i18n.js`: AR/EN dictionary + `t(key)` + bilingual field helper `bi(ar, en)`.
- `src/mock-data.js`: Realistic Saudi HR/Payroll seed data.
- `src/api.js`: Mock endpoints (`bootstrap`, `employees`, `documents`, `attendance`, `leaves`, `loans`, `payroll`, `settings`).
- `src/components/`: `layout.js`, `table.js`, `modal.js`.
- `src/views/`: `login.js`, `dashboard.js`, `employees.js`, `documents.js`, `attendance.js`, `leaves.js`, `loans.js`, `payroll.js`, `settings.js`.
