# PrimeMyCity — Operational MVP Initiatives (Odoo-Backed Architecture)

> **Core Architecture Rule:** Keep **Odoo as the backbone driver (single source of truth)** for accounting, ZATCA e-invoicing, POS ledger, and inventory valuation. Build lightweight, high-UX **satellite pages/modules** (standalone or inside Prime ERP) that talk to Odoo via API with a **human review/staging step** before writing data.

---

## MVP 1: Warehouse Vendor Invoice → Auto Product & PO Importer (Priority #1)

### Problem
When suppliers deliver shipments with dozens or hundreds of items, warehouse staff manually enter products and purchase lines one by one. This takes hours, delays getting goods onto shelves, and introduces barcode/cost errors.

### MVP Scope (Showable Product)
1. **Upload / Input Screen** (module inside Prime ERP or standalone page):
   - **Mode A (Immediate & Highest Accuracy):** Upload supplier Excel/CSV invoice file.
   - **Mode B (Phase 2 / Demo Wow-Factor):** Upload PDF/photo of supplier invoice → OCR/AI extraction into structured rows.
2. **Staging & Validation Table (Human-in-the-Loop Safeguard):**
   - Displays parsed rows: `Barcode`, `Product Name`, `Qty`, `Unit Cost`, `Suggested Sale Price`, `Margin %`.
   - Checks each barcode against **Odoo** via API:
     - **Existing product:** Flags if vendor cost changed (highlights margin impact!).
     - **New product:** Marks as "Will Create in Odoo".
   - Highlights missing barcodes, negative margins, or duplicate rows before anything touches Odoo.
3. **One-Click Push to Odoo (Draft Mode First):**
   - Creates missing products in Odoo and generates a **Draft Purchase Order / Vendor Bill** in Odoo (never auto-confirms accounting entries; Finance/Warehouse confirms inside Odoo).

### Demo Pitch to Management
Upload a real 50-item supplier invoice live → show it validated with cost-change warnings and pushed as a Draft PO in Odoo in **under 2 minutes** instead of 2 hours.

---

## MVP 2: Smart Price-Tag Change Queue (Zebra-Ready, Low-Cost Alternative to Full ESL) (Priority #2)

### Problem
When product prices change in Odoo, physical shelf tags stay outdated, causing checkout disputes and risking **Ministry of Commerce (وزارة التجارة)** price-mismatch fines. Full-store Electronic Shelf Labels (ESLs) are too expensive right now (~100k–350k+ SAR for discount retail).

### MVP Scope (Showable Product)
1. **Price-Change Tracker (Odoo Read-Only Sync):**
   - Polls Odoo `product.template` / `product.product` (or compares current prices against last printed snapshot).
   - Automatically detects every product whose `list_price` changed since last print.
2. **Pending Shelf Labels Queue (Simple Web Page / Mobile-Friendly):**
   - Lists only products with changed prices (`Old Price → New Price`, `Barcode`, `Category/Aisle`).
   - Supports barcode scan (via Zebra handheld or phone camera) to verify/mark shelf tag as updated.
3. **Instant Label Print (Zebra Thermal / ZPL or Print Sheet):**
   - One-click **"Print Changed Labels"** generating clean shelf-tag PDF/ZPL output (product name, barcode, SAR price, VAT-inclusive note).
   - Marks items as **"Printed & Pending Placement"** → **"Verified on Shelf"**.
4. **Future Path:** Once Odoo is stable, ESLs can be piloted selectively on top 50–100 promo end-caps without changing the workflow.

### Demo Pitch to Management
Change 3 product prices in Odoo → open the page → show those exact 3 labels ready to print in 1 click, with an audit log proving shelf prices match POS prices.

---

## MVP 3: Store Hiring & Job Application Portal (Priority #3 — Fastest Quick Win)

### Problem
Job seekers walk into the store office constantly to drop off CVs or ask about vacancies, interrupting daily operations.

### MVP Scope (Showable Product)
1. **Public Careers Page (Simple Standalone Page Outside Prime ERP):**
   - Clean Arabic/English mobile-first page listing open store roles (Cashier, Warehouse Worker, Shelf Stocker, etc.).
   - Simple form: Full Name, Phone/WhatsApp, Nationality/Iqama Transferable (Yes/No), Position Applied For, Experience summary, optional CV upload.
   - Generates a **printable QR Code Poster** to place at the store entrance & reception.
2. **Applicant Inbox (Module Inside Prime ERP):**
   - View incoming applications, filter by role/status (`New`, `Shortlisted`, `Interview`, `Rejected`), and one-click **WhatsApp contact button**.
   - Optional later bridge: Push hired candidates straight into Prime ERP / Odoo Employee creation.

### Demo Pitch to Management
Scan the QR code on Saud/Abdulrahman's phone → submit a test application in 30 seconds → show it appear live in the applicant inbox with a 1-click WhatsApp interview button.

---

## Recommended Build Sequence
1. **Build MVP 3 (Hiring Page + QR)** first if you want a **1-day visible win** to build momentum.
2. **Build MVP 1 (Warehouse Invoice Importer)** as your **flagship executive demo** (biggest time & money ROI).
3. **Build MVP 2 (Smart Price-Tag Queue)** right after to showcase cost-saving architectural judgment (solving the ESL problem at 10x lower cost).

---

## Non-Negotiable Safety Rules for All MVPs
- **Odoo stays the source of truth** for accounting, ZATCA, inventory ledger, and POS.
- **Draft-first writes:** Never auto-post financial journals or confirmed stock moves without a human confirmation step.
- **Read-only test mode:** Every Odoo integration starts in read-only/preview mode until verified on real data.
- **Keep scope tight:** Ship a working 80% MVP fast, demo it on real store data, and only expand features after management buys in.
