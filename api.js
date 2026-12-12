<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>برايم | نظام الموارد البشرية</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700;800;900&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script src="https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js"></script>
  <style>
    /* ==========================================================================
       1. PRIME BRAND DESIGN TOKENS & RESET
       ========================================================================== */
    :root {
      --prime-green: #06402B;
      --prime-green-dark: #042B1D;
      --prime-green-mid: #0D5C3F;
      --prime-green-soft: #E6F2EC;
      --prime-amber: #FBBF24;
      --prime-amber-hover: #E5A910;
      --prime-amber-soft: #FEF6DC;
      --prime-cream: #FAF7F2;
      --prime-cream-deep: #F1ECE1;
      --prime-white: #FFFFFF;
      --prime-ink: #1A2620;
      --prime-muted: #5A6E63;
      --prime-border: #DFD8C8;
      --prime-danger: #C8332B;
      --prime-danger-soft: #FDECEC;
      --prime-success: #117A42;
      --prime-success-soft: #E3F6EC;
      --prime-warning: #B47800;
      --prime-warning-soft: #FFF4D6;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      height: 100%;
      font-family: 'IBM Plex Sans Arabic', 'Cairo', 'Segoe UI', Tahoma, sans-serif;
      background: var(--prime-cream);
      color: var(--prime-ink);
      font-size: 13.5px;
      line-height: 1.55;
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }

    h1, h2, h3, .font-cairo {
      font-family: 'Cairo', 'IBM Plex Sans Arabic', sans-serif;
    }

    /* ==========================================================================
       2. ELECTRON FRAMELESS TITLEBAR (AUTO-VISIBLE WHEN window.electronAPI EXISTS)
       ========================================================================== */
    .electron-titlebar {
      display: none;
      height: 34px;
      background: var(--prime-cream-deep);
      border-bottom: 1px solid var(--prime-border);
      flex-direction: row-reverse;
      justify-content: space-between;
      align-items: center;
      padding: 0 0 0 14px;
      -webkit-app-region: drag;
      user-select: none;
      flex-shrink: 0;
      position: relative;
      z-index: 9000;
    }

    body.is-electron .electron-titlebar {
      display: flex;
    }

    .electron-title {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
      font-weight: 800;
      color: var(--prime-green-dark);
      -webkit-app-region: drag;
    }

    .win-badge {
      width: 20px;
      height: 20px;
      border-radius: 5px;
      background: var(--prime-green);
      color: var(--prime-amber);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 900;
    }

    .electron-controls {
      display: flex;
      flex-direction: row-reverse;
      align-items: stretch;
      height: 100%;
      -webkit-app-region: no-drag;
    }

    .electron-controls button {
      -webkit-app-region: no-drag;
      border: none;
      background: transparent;
      width: 46px;
      height: 100%;
      font-family: Arial, sans-serif;
      font-size: 16px;
      font-weight: 600;
      color: var(--prime-green-dark);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: background-color 0.15s ease, color 0.15s ease;
    }

    #btn-min:hover,
    #btn-max:hover {
      background-color: rgba(6, 64, 43, 0.14);
      color: var(--prime-green);
    }

    #btn-close:hover {
      background-color: #C62828;
      color: #FFFFFF;
    }

    /* ==========================================================================
       3. APP SHELL & SIDEBAR
       ========================================================================== */
    .app-frame {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background: var(--prime-cream);
    }

    body.is-electron .app-frame {
      height: 100vh;
      overflow: hidden;
    }

    .app-shell {
      display: flex;
      flex: 1;
      min-height: 100vh;
    }

    body.is-electron .app-shell {
      min-height: 0;
      height: calc(100vh - 34px);
      overflow: hidden;
    }

    .mobile-topbar {
      display: none;
    }

    .drawer-backdrop {
      display: none;
    }

    .sidebar {
      width: 246px;
      background: var(--prime-green);
      color: var(--prime-cream);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      flex-shrink: 0;
      border-left: 1px solid var(--prime-green-dark);
      overflow-y: auto;
      z-index: 200;
    }

    .brand-box {
      padding: 16px 14px 14px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      border-bottom: 2px solid var(--prime-amber);
      background: rgba(4, 43, 29, 0.45);
      position: relative;
    }

    .drawer-close-btn {
      display: none;
    }

    .brand-sub {
      font-size: 13px;
      font-weight: 800;
      color: var(--prime-cream);
      letter-spacing: 0.2px;
    }

    .user-session-badge {
      font-size: 11px;
      font-weight: 700;
      color: var(--prime-amber);
      background: rgba(4, 43, 29, 0.75);
      padding: 2px 10px;
      border-radius: 99px;
      margin-top: 2px;
    }

    .nav-list {
      display: flex;
      flex-direction: column;
      padding: 10px;
      gap: 4px;
    }

    .nav-btn {
      display: flex;
      align-items: center;
      gap: 11px;
      width: 100%;
      border: none;
      background: transparent;
      border-radius: 10px;
      text-align: right;
      padding: 9px 13px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      color: #E3EFE8;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
      user-select: none;
    }

    .nav-btn svg {
      width: 19px;
      height: 19px;
      flex-shrink: 0;
    }

    .nav-btn:hover {
      background: rgba(255, 255, 255, 0.12);
      color: #FFFFFF;
    }

    .nav-btn.is-active {
      background: var(--prime-cream);
      color: var(--prime-green);
      box-shadow: inset -4px 0 0 var(--prime-amber), 0 2px 6px rgba(4, 43, 29, 0.24);
      font-weight: 800;
    }

    .sb-foot {
      padding: 12px 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      border-top: 1px solid rgba(255, 255, 255, 0.14);
    }

    .save-note {
      text-align: center;
      font-size: 11px;
      font-weight: 700;
      min-height: 18px;
      color: #B8D4C4;
    }

    .sb-btn {
      width: 100%;
      padding: 8px 12px;
      border: none;
      border-radius: 8px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
      transition: transform 0.12s ease, filter 0.15s ease;
    }

    .sb-btn:hover { filter: brightness(1.06); transform: translateY(-1px); }
    .sb-btn:active { transform: scale(0.98); }

    .btn-sb-save {
      background: var(--prime-amber);
      color: var(--prime-green-dark);
    }

    .btn-sb-exit {
      background: var(--prime-danger);
      color: #FFFFFF;
    }

    .sb-icons {
      display: flex;
      justify-content: center;
      gap: 14px;
      margin-top: 2px;
    }

    .circle-ico {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.15s ease;
    }

    .circle-ico:hover { transform: scale(1.08); }

    /* ==========================================================================
       4. MAIN WORKSPACE & SHARED COMPONENTS
       ========================================================================== */
    .main-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
      background: var(--prime-cream);
      overflow-y: auto;
    }

    .view-screen {
      display: none;
      flex-direction: column;
      flex: 1;
      padding: 18px 24px 30px;
      gap: 14px;
      width: 100%;
      max-width: 100%;
    }

    .view-screen.is-visible {
      display: flex;
    }

    .page-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }

    .title-block {
      display: flex;
      flex-direction: column;
    }

    .title-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .accent-bar {
      width: 5px;
      height: 26px;
      background: var(--prime-green);
      border-radius: 3px;
      position: relative;
      flex-shrink: 0;
    }

    .accent-bar::after {
      content: "";
      position: absolute;
      bottom: 0;
      left: 0;
      width: 5px;
      height: 8px;
      background: var(--prime-amber);
      border-radius: 3px;
    }

    .page-h1 {
      font-size: 21px;
      font-weight: 800;
      color: var(--prime-green-dark);
      line-height: 1.25;
    }

    .page-sub {
      font-size: 12px;
      color: var(--prime-muted);
      padding-right: 15px;
      margin-top: 2px;
      font-weight: 600;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .btn {
      font-family: inherit;
      font-weight: 700;
      font-size: 12.5px;
      border-radius: 8px;
      padding: 7px 14px;
      min-height: 36px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      border: 1.5px solid transparent;
      transition: transform 0.12s ease, background-color 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
      user-select: none;
      white-space: nowrap;
    }

    .btn:hover { transform: translateY(-1px); }
    .btn:active { transform: scale(0.98); }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

    .btn-sm {
      min-height: 28px;
      padding: 3px 10px;
      font-size: 11.5px;
      border-radius: 6px;
    }

    .btn-green {
      background: var(--prime-green);
      color: var(--prime-white);
      box-shadow: 0 2px 6px rgba(6, 64, 43, 0.2);
    }
    .btn-green:hover { background: var(--prime-green-mid); }

    .btn-amber {
      background: var(--prime-amber);
      color: var(--prime-green-dark);
      font-weight: 800;
    }
    .btn-amber:hover { background: var(--prime-amber-hover); }

    .btn-danger {
      background: var(--prime-danger);
      color: #FFFFFF;
    }
    .btn-danger:hover { filter: brightness(1.08); }

    .btn-outline {
      background: var(--prime-white);
      color: var(--prime-green-dark);
      border-color: var(--prime-border);
    }
    .btn-outline:hover {
      background: var(--prime-cream-deep);
      border-color: var(--prime-green);
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 12px;
    }

    .kpi-card {
      background: var(--prime-white);
      border: 1px solid var(--prime-border);
      border-top: 4px solid var(--prime-green);
      border-radius: 10px;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 94px;
      box-shadow: 0 2px 6px rgba(6, 64, 43, 0.04);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    .kpi-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 14px rgba(6, 64, 43, 0.08);
    }

    .kpi-card.top-amber { border-top-color: var(--prime-amber); }
    .kpi-card.top-red { border-top-color: var(--prime-danger); }

    .kpi-top {
      display: flex;
      align-items: center;
      gap: 9px;
    }

    .kpi-ico {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .ico-green { background: var(--prime-green-soft); color: var(--prime-green); }
    .ico-amber { background: var(--prime-amber-soft); color: var(--prime-warning); }
    .ico-red   { background: var(--prime-danger-soft); color: var(--prime-danger); }

    .kpi-lbl {
      font-size: 12px;
      font-weight: 700;
      color: var(--prime-muted);
    }

    .kpi-val {
      font-size: 24px;
      font-weight: 800;
      text-align: center;
      color: var(--prime-green-dark);
      line-height: 1.25;
      margin: 4px 0;
    }

    .kpi-val.c-green { color: var(--prime-green); }
    .kpi-val.c-amber { color: #C48200; }
    .kpi-val.c-red   { color: var(--prime-danger); }

    .kpi-foot {
      font-size: 11px;
      color: var(--prime-muted);
      font-weight: 600;
    }

    .filter-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .search-box {
      flex: 1;
      min-width: 220px;
      position: relative;
      display: flex;
      align-items: center;
    }

    .search-box svg {
      position: absolute;
      right: 11px;
      width: 15px;
      height: 15px;
      color: var(--prime-muted);
      pointer-events: none;
    }

    .ctrl-input,
    .ctrl-select {
      height: 36px;
      background: var(--prime-white);
      border: 1px solid var(--prime-border);
      border-radius: 8px;
      padding: 0 12px;
      font-family: inherit;
      font-size: 12.5px;
      color: var(--prime-ink);
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .search-box .ctrl-input {
      width: 100%;
      padding-right: 34px;
    }

    .ctrl-select {
      min-width: 145px;
      cursor: pointer;
    }

    .ctrl-input:focus,
    .ctrl-select:focus {
      border-color: var(--prime-green);
      box-shadow: 0 0 0 3px rgba(6, 64, 43, 0.12);
    }

    .workspace-split {
      display: flex;
      gap: 14px;
      flex: 1;
      min-height: 0;
      align-items: flex-start;
    }

    .table-col {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
      width: 100%;
    }

    .table-card {
      background: var(--prime-white);
      border: 1px solid var(--prime-border);
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 2px 6px rgba(6, 64, 43, 0.04);
      width: 100%;
    }

    .table-scroll {
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      width: 100%;
    }

    table.prime-tbl {
      width: 100%;
      border-collapse: collapse;
      text-align: center;
      font-size: 12.5px;
    }

    table.prime-tbl thead tr {
      background: var(--prime-green);
      color: var(--prime-cream);
      border-bottom: 2px solid var(--prime-amber);
    }

    table.prime-tbl th {
      padding: 10px 12px;
      font-weight: 700;
      font-size: 12px;
      white-space: nowrap;
    }

    table.prime-tbl td {
      padding: 8px 12px;
      border-bottom: 1px solid #F1ECE0;
      color: var(--prime-ink);
      white-space: nowrap;
    }

    table.prime-tbl tbody tr {
      cursor: pointer;
      transition: background-color 0.12s ease;
    }

    table.prime-tbl tbody tr:nth-child(even) {
      background: #FCFBF6;
    }

    table.prime-tbl tbody tr:hover {
      background: var(--prime-amber-soft);
    }

    table.prime-tbl tbody tr.is-selected {
      background: var(--prime-green-soft) !important;
      box-shadow: inset -4px 0 0 var(--prime-green);
    }

    .td-bold {
      font-weight: 700;
      color: var(--prime-green-dark);
    }

    .empty-state-cell {
      padding: 28px 14px !important;
      color: var(--prime-muted) !important;
      font-weight: 600;
      text-align: center;
      cursor: default;
    }

    .table-foot-note {
      font-size: 11.5px;
      color: var(--prime-muted);
      font-weight: 600;
      margin-top: 8px;
      text-align: left;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 82px;
      height: 24px;
      padding: 0 10px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 700;
    }

    .b-green {
      background: var(--prime-success-soft);
      color: var(--prime-success);
      border: 1px solid rgba(17, 122, 66, 0.22);
    }

    .b-red {
      background: var(--prime-danger-soft);
      color: var(--prime-danger);
      border: 1px solid rgba(200, 51, 43, 0.22);
    }

    .b-amber {
      background: var(--prime-warning-soft);
      color: var(--prime-warning);
      border: 1px solid rgba(251, 191, 36, 0.45);
    }

    .b-gray {
      background: #F1EFE8;
      color: #5A635E;
      border: 1px solid #DFDCD0;
    }

    .detail-drawer {
      width: 280px;
      background: var(--prime-white);
      border: 1px solid var(--prime-border);
      border-top: 4px solid var(--prime-amber);
      border-radius: 10px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      flex-shrink: 0;
      box-shadow: 0 2px 6px rgba(6, 64, 43, 0.04);
      gap: 12px;
    }

    .drawer-head {
      font-size: 13.5px;
      font-weight: 800;
      color: var(--prime-green-dark);
      padding-bottom: 8px;
      border-bottom: 1px solid var(--prime-cream-deep);
      display: flex;
      align-items: center;
      gap: 7px;
    }

    .drawer-head::before {
      content: "";
      width: 4px;
      height: 15px;
      background: var(--prime-green);
      border-radius: 2px;
    }

    .drawer-empty {
      text-align: center;
      color: var(--prime-muted);
      font-size: 12px;
      padding: 18px 8px;
      line-height: 1.6;
    }

    .drawer-kv-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
      width: 100%;
    }

    .drawer-kv {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding-bottom: 6px;
      border-bottom: 1px dashed #ECE6D3;
      font-size: 12px;
    }

    .drawer-kv span:first-child {
      color: var(--prime-muted);
      font-weight: 600;
    }

    .drawer-kv span:last-child {
      color: var(--prime-green-dark);
      font-weight: 700;
      text-align: left;
    }

    .dash-bottom {
      display: grid;
      grid-template-columns: 1fr 1fr 0.9fr;
      gap: 14px;
      flex: 1;
    }

    .panel-box {
      background: var(--prime-white);
      border: 1px solid var(--prime-border);
      border-radius: 10px;
      padding: 15px 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 2px 6px rgba(6, 64, 43, 0.04);
      gap: 10px;
    }

    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 9px;
      border-bottom: 1px solid var(--prime-cream-deep);
      margin-bottom: 4px;
    }

    .panel-title-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .gold-strip {
      width: 4px;
      height: 17px;
      background: var(--prime-amber);
      border-radius: 2px;
    }

    .panel-title {
      font-size: 14.5px;
      font-weight: 800;
      color: var(--prime-green-dark);
    }

    .panel-meta {
      font-size: 11.5px;
      font-weight: 700;
      color: var(--prime-muted);
    }

    .panel-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .panel-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 6px;
      border-bottom: 1px solid #F3EFE0;
      border-radius: 6px;
      gap: 8px;
    }

    .panel-row:hover {
      background: var(--prime-cream);
    }

    .panel-row:last-child {
      border-bottom: none;
    }

    .row-main {
      font-size: 12.5px;
      font-weight: 700;
      color: var(--prime-green-dark);
    }

    .row-sub {
      font-size: 11px;
      color: var(--prime-muted);
    }

    .alert-sq {
      width: 9px;
      height: 9px;
      border-radius: 2px;
      background: var(--prime-danger);
      flex-shrink: 0;
    }

    .dept-item {
      display: flex;
      flex-direction: column;
      gap: 5px;
      padding: 6px 0;
    }

    .dept-top {
      display: flex;
      justify-content: space-between;
      font-size: 12.5px;
      font-weight: 700;
      color: var(--prime-green-dark);
    }

    .bar-track {
      width: 100%;
      height: 8px;
      background: var(--prime-cream-deep);
      border-radius: 99px;
      overflow: hidden;
    }

    .bar-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--prime-amber) 0%, var(--prime-green) 100%);
      border-radius: 99px;
    }

    .view-all-btn {
      width: 100%;
      height: 36px;
      background: var(--prime-cream);
      border: 1px solid var(--prime-border);
      border-radius: 8px;
      color: var(--prime-green);
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;
    }

    .view-all-btn:hover {
      background: var(--prime-green);
      color: var(--prime-white);
      border-color: var(--prime-green);
    }

    .cards-grid-2 {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 14px;
    }

    .form-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .field-grp {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .field-lbl {
      font-size: 12px;
      font-weight: 700;
      color: var(--prime-green-dark);
    }

    .field-hint {
      font-size: 11px;
      color: var(--prime-muted);
    }

    .toggle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 12px;
      background: var(--prime-cream);
      border: 1px solid var(--prime-border);
      border-radius: 8px;
      gap: 10px;
    }

    .toggle-switch {
      width: 42px;
      height: 22px;
      accent-color: var(--prime-green);
      cursor: pointer;
    }

    .danger-zone-panel {
      background: var(--prime-danger-soft);
      border: 1.5px solid rgba(200, 51, 43, 0.35);
      border-top: 4px solid var(--prime-danger);
      border-radius: 10px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    /* ==========================================================================
       5. LOGIN OVERLAY, MODALS, PAYSLIP & TOAST NOTIFICATIONS
       ========================================================================== */
    .login-overlay {
      position: fixed;
      inset: 0;
      background: radial-gradient(circle at top, var(--prime-green) 0%, var(--prime-green-dark) 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 20000;
      padding: 16px;
    }

    .login-card {
      background: var(--prime-cream);
      border: 1px solid var(--prime-border);
      border-top: 5px solid var(--prime-amber);
      border-radius: 14px;
      width: 100%;
      max-width: 390px;
      padding: 28px 24px;
      box-shadow: 0 22px 48px rgba(0, 0, 0, 0.38);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .login-brand {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 6px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--prime-border);
    }

    .login-err {
      display: none;
      background: var(--prime-danger-soft);
      color: var(--prime-danger);
      border: 1px solid rgba(200, 51, 43, 0.3);
      padding: 9px 12px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
    }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(4, 43, 29, 0.56);
      backdrop-filter: blur(2px);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 10000;
      padding: 16px;
    }

    .modal-backdrop.is-open {
      display: flex;
    }

    .modal-card {
      background: var(--prime-white);
      border: 1px solid var(--prime-border);
      border-top: 5px solid var(--prime-green);
      border-radius: 12px;
      width: 100%;
      max-width: 540px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 18px 40px rgba(4, 43, 29, 0.28);
      animation: modalPop 0.16s ease-out;
    }

    @keyframes modalPop {
      from { opacity: 0; transform: translateY(10px) scale(0.97); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }

    .modal-head {
      padding: 14px 18px;
      background: var(--prime-cream);
      border-bottom: 1px solid var(--prime-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .modal-title {
      font-size: 15.5px;
      font-weight: 800;
      color: var(--prime-green-dark);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .modal-title::before {
      content: "";
      width: 4px;
      height: 16px;
      background: var(--prime-amber);
      border-radius: 2px;
    }

    .modal-x {
      background: transparent;
      border: none;
      font-size: 22px;
      color: var(--prime-muted);
      cursor: pointer;
      width: 30px;
      height: 30px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .modal-x:hover {
      background: var(--prime-danger-soft);
      color: var(--prime-danger);
    }

    .modal-body {
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 13px;
    }

    .modal-foot {
      padding: 12px 18px;
      background: var(--prime-cream);
      border-top: 1px solid var(--prime-border);
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }

    .excel-dropzone {
      border: 2px dashed var(--prime-green);
      background: var(--prime-green-soft);
      border-radius: 10px;
      padding: 20px 16px;
      text-align: center;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .excel-dropzone:hover,
    .excel-dropzone.is-dragover {
      background: var(--prime-amber-soft);
      border-color: var(--prime-amber-hover);
    }

    .excel-progress-wrap {
      width: 100%;
      height: 10px;
      background: var(--prime-cream-deep);
      border-radius: 99px;
      overflow: hidden;
      margin-top: 6px;
    }

    .excel-progress-bar {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, var(--prime-amber) 0%, var(--prime-green) 100%);
      transition: width 0.2s ease;
    }

    .toast-box {
      position: fixed;
      bottom: 20px;
      left: 20px;
      right: auto;
      max-width: calc(100vw - 40px);
      background: var(--prime-green-dark);
      color: var(--prime-cream);
      border-right: 4px solid var(--prime-amber);
      padding: 11px 16px;
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 700;
      box-shadow: 0 8px 20px rgba(4, 43, 29, 0.3);
      z-index: 11000;
      opacity: 0;
      transform: translateY(12px);
      pointer-events: none;
      transition: opacity 0.2s ease, transform 0.2s ease;
    }

    .toast-box.is-shown {
      opacity: 1;
      transform: translateY(0);
    }

    /* Payslip Print Sheet */
    .payslip-box {
      border: 1.5px solid var(--prime-green);
      border-radius: 10px;
      padding: 16px;
      background: var(--prime-cream);
    }

    .payslip-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px 16px;
      margin-top: 10px;
      font-size: 12.5px;
    }

    @media print {
      body * { visibility: hidden !important; }
      #prime-modal, #prime-modal * { visibility: visible !important; }
      #prime-modal { position: absolute; inset: 0; background: #fff; }
      .modal-foot, .modal-x { display: none !important; }
    }

    /* ==========================================================================
       6. MOBILE-FIRST & TABLET RESPONSIVE LAYOUT (<= 900px)
       ========================================================================== */
    @media (max-width: 1150px) {
      .kpi-grid { grid-template-columns: repeat(3, 1fr); }
      .dash-bottom { grid-template-columns: 1fr; }
      .workspace-split { flex-direction: column; }
      .detail-drawer { width: 100%; }
    }

    @media (max-width: 900px) {
      .app-shell { flex-direction: column; min-height: 100vh; }

      .mobile-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 54px;
        background: var(--prime-green);
        color: var(--prime-cream);
        padding: 0 14px;
        position: sticky;
        top: 0;
        z-index: 500;
        border-bottom: 2px solid var(--prime-amber);
        box-shadow: 0 2px 10px rgba(4, 43, 29, 0.22);
      }

      .mobile-brand { display: flex; align-items: center; gap: 10px; }
      .mobile-brand-title { font-size: 15px; font-weight: 800; color: var(--prime-cream); line-height: 1.15; }
      .mobile-brand-sub { font-size: 10.5px; color: var(--prime-amber); font-weight: 700; }
      .mobile-top-actions { display: flex; align-items: center; gap: 8px; }

      .mobile-save-btn {
        background: var(--prime-amber);
        color: var(--prime-green-dark);
        border: none;
        border-radius: 7px;
        padding: 6px 12px;
        font-family: inherit;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }

      .hamburger-btn {
        width: 38px;
        height: 38px;
        border-radius: 8px;
        border: 1px solid rgba(250, 247, 242, 0.28);
        background: rgba(4, 43, 29, 0.45);
        color: var(--prime-cream);
        font-size: 20px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }

      .drawer-backdrop {
        display: block;
        position: fixed;
        inset: 0;
        background: rgba(4, 43, 29, 0.55);
        backdrop-filter: blur(2px);
        z-index: 900;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.22s ease;
      }

      .drawer-backdrop.is-open { opacity: 1; pointer-events: auto; }

      .sidebar {
        position: fixed;
        top: 0;
        right: 0;
        bottom: 0;
        width: 275px;
        max-width: 82vw;
        z-index: 1000;
        transform: translateX(105%);
        transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        box-shadow: -8px 0 28px rgba(4, 43, 29, 0.35);
      }

      .sidebar.is-open { transform: translateX(0); }

      .drawer-close-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        position: absolute;
        top: 10px;
        left: 10px;
        width: 32px;
        height: 32px;
        border-radius: 8px;
        border: 1px solid rgba(250, 247, 242, 0.25);
        background: rgba(4, 43, 29, 0.5);
        color: var(--prime-cream);
        font-size: 19px;
        cursor: pointer;
      }

      .view-screen { padding: 14px 14px 28px; gap: 12px; }
      .page-h1 { font-size: 18px; }
      .kpi-grid { grid-template-columns: repeat(2, 1fr); gap: 9px; }
      .kpi-grid .kpi-card:last-child:nth-child(odd) { grid-column: 1 / -1; }
      .kpi-val { font-size: 20px; }
      .filter-bar { flex-direction: column; align-items: stretch; }
      .search-box, .ctrl-select, .filter-bar .btn { width: 100%; min-width: 0; }
      .cards-grid-2, .form-grid-2 { grid-template-columns: 1fr; }
      .header-actions { width: 100%; }
      .header-actions .btn { flex: 1; }
      .toast-box { left: 14px; right: 14px; bottom: 14px; text-align: center; }
    }
  </style>
</head>
<body>

  <!-- ========================================================================
       0. LOGIN OVERLAY (AUTHENTICATES AGAINST LIVE CLOUDFLARE WORKERS D1)
       ======================================================================== -->
  <div id="loginOverlay" class="login-overlay">
    <form id="loginForm" class="login-card">
      <div class="login-brand">
        <div style="background:var(--prime-green);padding:10px 14px;border-radius:12px;border-bottom:3px solid var(--prime-amber);">
          <svg width="56" height="60" viewBox="0 0 160 175" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M52 24C60 8 88 6 116 18C144 30 152 56 142 76C132 94 106 100 84 96C68 93 58 84 52 72C46 61 36 62 30 76C25 88 22 104 20 112C18 117 10 116 6 111C2 106 4 90 12 72C21 52 38 43 52 48C63 52 67 66 76 74C86 82 110 81 119 68C127 56 118 40 96 32C78 26 60 28 50 35C48 31 49 27 52 24Z" fill="#FAF7F2"/>
            <path d="M72 56H116L110 71C108 75 103 77 94 77C85 77 80 75 78 71L72 56Z" fill="#FBBF24"/>
            <circle cx="80" cy="108" r="8" fill="#FBBF24"/>
            <circle cx="106" cy="108" r="8" fill="#FBBF24"/>
          </svg>
        </div>
        <h2 style="font-size:18px;font-weight:800;color:var(--prime-green-dark);">برايم | نظام الموارد البشرية</h2>
        <p style="font-size:12px;color:var(--prime-muted);font-weight:600;">يرجى تسجيل الدخول للوصول إلى المنصة السحابية</p>
      </div>

      <div id="loginError" class="login-err"></div>

      <div class="field-grp">
        <label class="field-lbl" for="loginUser">اسم المستخدم</label>
        <input id="loginUser" type="text" class="ctrl-input" required autocomplete="username" placeholder="admin" />
      </div>

      <div class="field-grp">
        <label class="field-lbl" for="loginPass">كلمة المرور</label>
        <input id="loginPass" type="password" class="ctrl-input" required autocomplete="current-password" placeholder="••••••••••••" />
      </div>

      <button type="submit" id="btn-login-submit" class="btn btn-green" style="width:100%;height:40px;font-size:13.5px;">تسجيل الدخول</button>
    </form>
  </div>

  <div class="app-frame">
    <!-- ======================================================================
         1. ELECTRON FRAMELESS TITLE BAR
         ====================================================================== -->
    <div class="electron-titlebar">
      <div class="electron-title">
        <span class="win-badge">ب</span>
        <span>نظام الموارد البشرية – برايم</span>
      </div>
      <div class="electron-controls">
        <button id="btn-close" type="button" title="إغلاق">×</button>
        <button id="btn-max" type="button" title="تكبير / استعادة">□</button>
        <button id="btn-min" type="button" title="تصغير">−</button>
      </div>
    </div>

    <div class="app-shell">
      <!-- ====================================================================
           2. COMPACT STICKY MOBILE TOP BAR (<= 900px)
           ==================================================================== -->
      <header class="mobile-topbar">
        <div class="mobile-brand">
          <svg width="32" height="34" viewBox="0 0 160 175" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M52 24C60 8 88 6 116 18C144 30 152 56 142 76C132 94 106 100 84 96C68 93 58 84 52 72C46 61 36 62 30 76C25 88 22 104 20 112C18 117 10 116 6 111C2 106 4 90 12 72C21 52 38 43 52 48C63 52 67 66 76 74C86 82 110 81 119 68C127 56 118 40 96 32C78 26 60 28 50 35C48 31 49 27 52 24Z" fill="#FAF7F2"/>
            <path d="M72 56H116L110 71C108 75 103 77 94 77C85 77 80 75 78 71L72 56Z" fill="#FBBF24"/>
            <circle cx="80" cy="108" r="8" fill="#FBBF24"/>
            <circle cx="106" cy="108" r="8" fill="#FBBF24"/>
          </svg>
          <div>
            <div class="mobile-brand-title">برايم</div>
            <div class="mobile-brand-sub">نظام الموارد البشرية</div>
          </div>
        </div>

        <div class="mobile-top-actions">
          <button type="button" class="mobile-save-btn" id="btn-mobile-refresh">مزامنة</button>
          <button type="button" class="hamburger-btn" id="btn-open-drawer" aria-label="فتح القائمة" title="القائمة">☰</button>
        </div>
      </header>

      <div class="drawer-backdrop" id="drawer-backdrop"></div>

      <!-- ====================================================================
           3. BRAND SIDEBAR (9 VIEWS)
           ==================================================================== -->
      <aside class="sidebar" id="app-sidebar">
        <div>
          <div class="brand-box">
            <button type="button" class="drawer-close-btn" id="btn-close-drawer" aria-label="إغلاق القائمة">×</button>
            <svg width="72" height="78" viewBox="0 0 160 175" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="شعار برايم">
              <path d="M52 24C60 8 88 6 116 18C144 30 152 56 142 76C132 94 106 100 84 96C68 93 58 84 52 72C46 61 36 62 30 76C25 88 22 104 20 112C18 117 10 116 6 111C2 106 4 90 12 72C21 52 38 43 52 48C63 52 67 66 76 74C86 82 110 81 119 68C127 56 118 40 96 32C78 26 60 28 50 35C48 31 49 27 52 24Z" fill="#FAF7F2"/>
              <path d="M72 56H116L110 71C108 75 103 77 94 77C85 77 80 75 78 71L72 56Z" fill="#FBBF24"/>
              <circle cx="80" cy="108" r="8" fill="#FBBF24"/>
              <circle cx="106" cy="108" r="8" fill="#FBBF24"/>
              <path d="M132 134V146C132 151 128 154 122 154H112C112 162 105 167 94 167H88V158H93C98 158 101 155 101 150V138H112V146H121V134H132Z" fill="#FAF7F2"/>
              <rect x="74" y="126" width="10" height="28" rx="4" fill="#FAF7F2"/>
              <path d="M66 136V146C66 151 62 154 56 154H38C36 159 31 162 24 162H16V169H6V154C6 146 11 141 19 141C25 141 30 144 33 148H55V136H66ZM20 148C17 148 15 150 15 152C15 154 17 156 20 156C23 156 25 154 25 152C25 150 23 148 20 148Z" fill="#FAF7F2"/>
              <circle cx="124" cy="164" r="5.5" fill="#FBBF24"/>
              <circle cx="48" cy="164" r="5.5" fill="#FBBF24"/>
              <circle cx="61" cy="164" r="5.5" fill="#FBBF24"/>
            </svg>
            <div class="brand-sub">نظام الموارد البشرية</div>
            <div id="currentUserName" class="user-session-badge">—</div>
          </div>

          <nav class="nav-list" aria-label="القائمة الرئيسية">
            <button type="button" class="nav-btn is-active" data-nav="view-dashboard">
              <svg viewBox="0 0 24 24" fill="none"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" fill="#FBBF24" stroke="#042B1D" stroke-width="1.6"/></svg>
              <span>لوحة التحكم</span>
            </button>
            <button type="button" class="nav-btn" data-nav="view-employees" data-module="hr_employees">
              <svg viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3.5" fill="#FBBF24"/><path d="M3 19c0-3.3 2.7-6 6-6s6 2.7 6 6" fill="currentColor"/><circle cx="16.5" cy="9" r="2.6" fill="#FBBF24" opacity="0.85"/><path d="M14.5 19c.4-2.5 2.3-4.5 4.8-4.5 1.2 0 2.2.4 2.7 1.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
              <span>الموظفون والعقود</span>
            </button>
            <button type="button" class="nav-btn" data-nav="view-documents" data-module="hr_docs">
              <svg viewBox="0 0 24 24" fill="none"><rect x="2" y="5" width="20" height="14" rx="2" fill="currentColor"/><rect x="2" y="5" width="20" height="3.5" fill="#FBBF24"/><circle cx="16.5" cy="13" r="2" fill="#06402B"/><line x1="5" y1="12" x2="11" y2="12" stroke="#06402B" stroke-width="1.6"/><line x1="5" y1="15" x2="10" y2="15" stroke="#06402B" stroke-width="1.6"/></svg>
              <span>الوثائق وتنبيهات الانتهاء</span>
            </button>
            <button type="button" class="nav-btn" data-nav="view-attendance" data-module="hr_attendance">
              <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="currentColor" stroke="#FBBF24" stroke-width="2"/><path d="M12 7v5l3.5 2" stroke="#06402B" stroke-width="2.2" stroke-linecap="round"/></svg>
              <span>الحضور والعمل الإضافي</span>
            </button>
            <button type="button" class="nav-btn" data-nav="view-leaves" data-module="hr_leaves">
              <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="17" rx="2" fill="currentColor"/><rect x="3" y="4" width="18" height="4.5" fill="#FBBF24"/><circle cx="8" cy="13" r="1.3" fill="#06402B"/><circle cx="12" cy="13" r="1.3" fill="#06402B"/><circle cx="16" cy="13" r="1.3" fill="#06402B"/><circle cx="8" cy="17" r="1.3" fill="#06402B"/><circle cx="12" cy="17" r="1.3" fill="#06402B"/></svg>
              <span>إدارة الإجازات</span>
            </button>
            <button type="button" class="nav-btn" data-nav="view-loans" data-module="hr_payroll">
              <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" fill="currentColor"/><circle cx="12" cy="12" r="3" fill="#FBBF24"/></svg>
              <span>السلف والقروض</span>
            </button>
            <button type="button" class="nav-btn" data-nav="view-payroll" data-module="hr_payroll">
              <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="6" width="18" height="13" rx="2" fill="currentColor"/><rect x="15" y="10.5" width="6" height="4" rx="1" fill="#FBBF24"/></svg>
              <span>مسير الرواتب و WPS</span>
            </button>
            <button type="button" class="nav-btn" data-nav="view-eosb" data-module="hr_payroll">
              <svg viewBox="0 0 24 24" fill="none"><rect x="4" y="3" width="16" height="18" rx="2" fill="currentColor"/><rect x="7" y="6" width="10" height="3" rx="1" fill="#FBBF24"/><circle cx="8.5" cy="13" r="1.2" fill="#06402B"/><circle cx="12" cy="13" r="1.2" fill="#06402B"/><circle cx="15.5" cy="13" r="1.2" fill="#06402B"/><circle cx="8.5" cy="17" r="1.2" fill="#06402B"/><circle cx="12" cy="17" r="1.2" fill="#06402B"/><circle cx="15.5" cy="17" r="1.2" fill="#06402B"/></svg>
              <span>مكافأة نهاية الخدمة</span>
            </button>
            <button type="button" class="nav-btn" data-nav="view-settings" data-module="core_settings">
              <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3.5" stroke="#FBBF24" stroke-width="2.2"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
              <span>الإعدادات</span>
            </button>
          </nav>
        </div>

        <div class="sb-foot">
          <div id="save-status" class="save-note">متصل بقاعدة البيانات السحابية</div>
          <button type="button" id="btn-sb-refresh" class="sb-btn btn-sb-save">مزامنة البيانات (1 طلب)</button>
          <button type="button" id="btn-sb-exit" class="sb-btn btn-sb-exit">تسجيل الخروج</button>
          <div class="sb-icons">
            <button type="button" class="circle-ico" id="btn-support" style="background:#FAF7F2; border:2px solid #FBBF24;" title="بيانات الجلسة">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8.5" r="4" fill="#06402B"/><path d="M5 20c0-3.8 3.1-6.5 7-6.5s7 2.7 7 6.5" fill="#042B1D"/></svg>
            </button>
            <button type="button" class="circle-ico" id="btn-whatsapp" style="background:#25D366; color:#fff; border:2px solid #FAF7F2;" title="الدعم الفني واتساب">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2.01.89 2.15.07.15.12.32.02.51-.1.19-.15.31-.29.48-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.44.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.66-.15.27.1 1.7.8 1.99.95.29.14.48.22.55.34.07.12.07.7-.17 1.38z"/></svg>
            </button>
          </div>
        </div>
      </aside>

      <!-- ====================================================================
           4. MAIN WORKSPACE — ALL 9 INTERACTIVE VIEWS
           ==================================================================== -->
      <main class="main-area">

        <!-- VIEW 1: لوحة التحكم (DASHBOARD) -->
        <section id="view-dashboard" class="view-screen is-visible">
          <div class="page-header">
            <div class="title-block">
              <div class="title-row">
                <span class="accent-bar"></span>
                <h1 class="page-h1">لوحة التحكم</h1>
              </div>
              <div class="page-sub" id="dash-date-sub">نظام الموارد البشرية — برايم</div>
            </div>
            <div class="header-actions">
              <button type="button" class="btn btn-amber" id="btn-dash-import-excel" data-module="hr_employees" data-action="can_create">📥 استيراد من إكسل</button>
              <button type="button" class="btn btn-green" id="btn-dash-add-emp" data-module="hr_employees" data-action="can_create">+ إضافة موظف</button>
              <button type="button" class="btn btn-outline" id="btn-dash-refresh">تحديث</button>
            </div>
          </div>

          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-top">
                <span class="kpi-ico ico-green"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M3 19c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/></svg></span>
                <span class="kpi-lbl">إجمالي الموظفين</span>
              </div>
              <div class="kpi-val" id="dash-kpi-total">0</div>
              <div class="kpi-foot">جميع الموظفين المسجلين</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-top">
                <span class="kpi-ico ico-green"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="8" r="3.5"/><path d="M3 19c0-3.3 3-6 7-6"/><path d="M15 16l2 2 4-4"/></svg></span>
                <span class="kpi-lbl">على رأس العمل</span>
              </div>
              <div class="kpi-val c-green" id="dash-kpi-active">0</div>
              <div class="kpi-foot" id="dash-kpi-active-pct">0% من إجمالي الموظفين</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-top">
                <span class="kpi-ico ico-green"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 11h5v3h-5z"/></svg></span>
                <span class="kpi-lbl">الرواتب الشهرية</span>
              </div>
              <div class="kpi-val" id="dash-kpi-salaries">0</div>
              <div class="kpi-foot">إجمالي رواتب العاملين (ر.س)</div>
            </div>
            <div class="kpi-card top-amber">
              <div class="kpi-top">
                <span class="kpi-ico ico-amber"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="13" height="18" rx="1.5"/><path d="M14 17l5-5 2 2-5 5H14v-2z"/></svg></span>
                <span class="kpi-lbl">إجازات قيد المراجعة</span>
              </div>
              <div class="kpi-val c-amber" id="dash-kpi-leaves">0</div>
              <div class="kpi-foot">بانتظار اعتماد الإدارة</div>
            </div>
            <div class="kpi-card top-red">
              <div class="kpi-top">
                <span class="kpi-ico ico-red"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg></span>
                <span class="kpi-lbl">وثائق وعقود تنبيه</span>
              </div>
              <div class="kpi-val c-red" id="dash-kpi-alerts">0</div>
              <div class="kpi-foot">تنتهي خلال 60 يوماً أو منتهية</div>
            </div>
          </div>

          <div class="dash-bottom">
            <div class="panel-box">
              <div>
                <div class="panel-head">
                  <div class="panel-title-wrap"><span class="gold-strip"></span><h2 class="panel-title">متابعة العقود النشطة</h2></div>
                  <span class="panel-meta" id="dash-contracts-meta">0 عقد</span>
                </div>
                <div class="panel-list" id="dash-contracts-list">
                  <div class="drawer-empty">لا توجد عقود مسجلة حالياً</div>
                </div>
              </div>
              <button type="button" class="view-all-btn" data-nav="view-employees">عرض الموظفين والعقود</button>
            </div>

            <div class="panel-box">
              <div>
                <div class="panel-head">
                  <div class="panel-title-wrap"><span class="gold-strip"></span><h2 class="panel-title">تنبيهات الوثائق والإقامات</h2></div>
                  <span class="panel-meta" id="dash-alerts-meta">0 تنبيه</span>
                </div>
                <div class="panel-list" id="dash-alerts-list">
                  <div class="drawer-empty">لا توجد تنبيهات وثائق حالياً</div>
                </div>
              </div>
              <button type="button" class="view-all-btn" data-nav="view-documents">عرض الوثائق</button>
            </div>

            <div class="panel-box">
              <div>
                <div class="panel-head">
                  <div class="panel-title-wrap"><span class="gold-strip"></span><h2 class="panel-title">نسبة التوطين (نطاقات)</h2></div>
                  <span class="panel-meta" id="dash-nat-meta">0 موظف</span>
                </div>
                <div class="panel-list" id="dash-nat-list">
                  <div class="drawer-empty">أضف موظفين لعرض الإحصائيات</div>
                </div>
              </div>
              <button type="button" class="view-all-btn" data-nav="view-payroll">فتح مسير الرواتب</button>
            </div>
          </div>
        </section>

        <!-- VIEW 2: الموظفون والعقود (EMPLOYEES & CONTRACTS) -->
        <section id="view-employees" class="view-screen" data-filter-scope>
          <div class="page-header">
            <div class="title-block">
              <div class="title-row"><span class="accent-bar"></span><h1 class="page-h1">الموظفون والعقود</h1></div>
              <div class="page-sub">إدارة ملفات الموظفين السعوديين والمقيمين والعقود والبدلات</div>
            </div>
            <div class="header-actions">
              <button type="button" class="btn btn-amber" id="btn-emp-import-excel" data-module="hr_employees" data-action="can_create">📥 استيراد من إكسل</button>
              <button type="button" class="btn btn-green" id="btn-emp-add" data-module="hr_employees" data-action="can_create">+ إضافة موظف جديد</button>
            </div>
          </div>

          <div class="filter-bar">
            <div class="search-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
              <input type="text" class="ctrl-input js-search" placeholder="ابحث بالاسم أو الرقم الوظيفي أو رقم الهوية..." />
            </div>
            <select class="ctrl-select js-filter">
              <option value="">كل الجنسيات</option>
              <option>سعودي</option>
              <option>مقيم</option>
            </select>
            <select class="ctrl-select js-filter">
              <option value="">كل الحالات</option>
              <option>على رأس العمل</option>
              <option>موقوف</option>
            </select>
            <button type="button" class="btn btn-outline js-clear-filters">مسح الفلاتر</button>
          </div>

          <div class="workspace-split">
            <div class="table-col">
              <div class="table-card">
                <div class="table-scroll">
                  <table class="prime-tbl" id="tbl-employees">
                    <thead>
                      <tr>
                        <th>الرقم</th>
                        <th>اسم الموظف</th>
                        <th>الهوية / الإقامة</th>
                        <th>الجنسية</th>
                        <th>المسمى الوظيفي</th>
                        <th>نوع العقد</th>
                        <th>نهاية العقد</th>
                        <th>إجمالي الراتب</th>
                        <th>الحالة</th>
                      </tr>
                    </thead>
                    <tbody id="tbody-employees">
                      <tr><td colspan="9" class="empty-state-cell">لا يوجد موظفون مسجلون في قاعدة البيانات حالياً</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div class="table-foot-note">انقر على أي صف لعرض بطاقة الملف الوظيفي التفصيلية وتجديد العقد</div>
            </div>

            <aside class="detail-drawer">
              <div>
                <div class="drawer-head">ملف الموظف التفصيلي</div>
                <div id="emp-detail-body">
                  <div class="drawer-empty">اختر موظفاً من الجدول لعرض بياناته الوظيفية والراتب والآيبان</div>
                </div>
              </div>
              <div id="emp-drawer-actions" style="display:none; flex-direction:column; gap:6px;">
                <button type="button" class="btn btn-amber" style="width:100%;" id="btn-renew-contract">تجديد العقد</button>
                <button type="button" class="btn btn-outline" style="width:100%;" id="btn-calc-emp-eosb">حساب مكافأة نهاية الخدمة</button>
              </div>
            </aside>
          </div>
        </section>

        <!-- VIEW 3: الوثائق وتنبيهات الانتهاء (DOCUMENTS & EXPIRY ALERTS) -->
        <section id="view-documents" class="view-screen" data-filter-scope>
          <div class="page-header">
            <div class="title-block">
              <div class="title-row"><span class="accent-bar"></span><h1 class="page-h1">الوثائق وتنبيهات الانتهاء</h1></div>
              <div class="page-sub">متابعة الهويات الوطنية والإقامات والجوازات والتأمين الطبي وتواريخ انتهائها</div>
            </div>
            <div class="header-actions">
              <button type="button" class="btn btn-green" id="btn-add-doc" data-module="hr_docs" data-action="can_create">+ إضافة وثيقة</button>
            </div>
          </div>

          <div class="filter-bar">
            <div class="search-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
              <input type="text" class="ctrl-input js-search" placeholder="ابحث باسم الموظف أو رقم الوثيقة..." />
            </div>
            <select class="ctrl-select js-filter">
              <option value="">كل أنواع الوثائق</option>
              <option>هوية وطنية</option>
              <option>إقامة</option>
              <option>جواز سفر</option>
              <option>تأمين طبي</option>
              <option>رخصة عمل</option>
            </select>
            <button type="button" class="btn btn-outline js-clear-filters">مسح الفلاتر</button>
          </div>

          <div class="table-card">
            <div class="table-scroll">
              <table class="prime-tbl">
                <thead>
                  <tr>
                    <th>رقم الموظف</th>
                    <th>اسم الموظف</th>
                    <th>نوع الوثيقة</th>
                    <th>رقم الوثيقة</th>
                    <th>تاريخ الانتهاء</th>
                    <th>المتبقي</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody id="tbody-documents">
                  <tr><td colspan="7" class="empty-state-cell">لا توجد وثائق مسجلة حالياً</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- VIEW 4: الحضور والعمل الإضافي (ATTENDANCE & OVERTIME) -->
        <section id="view-attendance" class="view-screen" data-filter-scope>
          <div class="page-header">
            <div class="title-block">
              <div class="title-row"><span class="accent-bar"></span><h1 class="page-h1">الحضور والعمل الإضافي</h1></div>
              <div class="page-sub">تسجيل الحضور اليومي وساعات العمل الإضافي (1.5x) والغياب بدون عذر</div>
            </div>
            <div class="header-actions">
              <button type="button" class="btn btn-green" id="btn-add-attendance" data-module="hr_attendance" data-action="can_create">+ تسجيل حضور / إضافي</button>
            </div>
          </div>

          <div class="kpi-grid" style="grid-template-columns: repeat(4, 1fr);">
            <div class="kpi-card"><div class="kpi-lbl">سجلات الحضور</div><div class="kpi-val c-green" id="kpi-att-present">0</div><div class="kpi-foot" style="text-align:center;">أيام حضور مسجلة</div></div>
            <div class="kpi-card top-amber"><div class="kpi-lbl">إجمالي ساعات الإضافي</div><div class="kpi-val c-amber" id="kpi-att-ot">0</div><div class="kpi-foot" style="text-align:center;">تُحتسب بـ 1.5 ساعة</div></div>
            <div class="kpi-card top-red"><div class="kpi-lbl">غياب بدون عذر</div><div class="kpi-val c-red" id="kpi-att-absent">0</div><div class="kpi-foot" style="text-align:center;">يُخصم تلقائياً بالمسير</div></div>
            <div class="kpi-card"><div class="kpi-lbl">إجمالي السجلات</div><div class="kpi-val" id="kpi-att-total">0</div><div class="kpi-foot" style="text-align:center;">في قاعدة البيانات</div></div>
          </div>

          <div class="filter-bar">
            <div class="search-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
              <input type="text" class="ctrl-input js-search" placeholder="ابحث باسم الموظف أو الرقم أو التاريخ..." />
            </div>
            <select class="ctrl-select js-filter">
              <option value="">كل الحالات</option>
              <option>حاضر</option>
              <option>متأخر</option>
              <option>غائب</option>
            </select>
            <button type="button" class="btn btn-outline js-clear-filters">مسح الفلاتر</button>
          </div>

          <div class="table-card">
            <div class="table-scroll">
              <table class="prime-tbl">
                <thead>
                  <tr>
                    <th>التاريخ</th>
                    <th>الرقم</th>
                    <th>اسم الموظف</th>
                    <th>الحضور</th>
                    <th>الانصراف</th>
                    <th>التأخير (د)</th>
                    <th>ساعات الإضافي</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody id="tbody-attendance">
                  <tr><td colspan="8" class="empty-state-cell">لا توجد سجلات حضور مسجلة حالياً</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- VIEW 5: إدارة الإجازات (LEAVES) -->
        <section id="view-leaves" class="view-screen">
          <div class="page-header">
            <div class="title-block">
              <div class="title-row"><span class="accent-bar"></span><h1 class="page-h1">إدارة الإجازات</h1></div>
              <div class="page-sub">إدارة طلبات الإجازات واعتمادها أو رفضها وربط الإجازات بدون راتب بمسير الرواتب</div>
            </div>
            <div class="header-actions">
              <button type="button" class="btn btn-green" id="btn-add-leave" data-module="hr_leaves" data-action="can_create">+ طلب إجازة جديد</button>
            </div>
          </div>

          <div class="kpi-grid" style="grid-template-columns: repeat(4, 1fr);">
            <div class="kpi-card"><div class="kpi-lbl">إجمالي الطلبات</div><div class="kpi-val" id="kpi-total-leaves">0</div><div class="kpi-foot" style="text-align:center;">جميع طلبات الإجازة</div></div>
            <div class="kpi-card top-amber"><div class="kpi-lbl">قيد المراجعة</div><div class="kpi-val c-amber" id="kpi-pending-leaves">0</div><div class="kpi-foot" style="text-align:center;">بانتظار اعتماد الإدارة</div></div>
            <div class="kpi-card"><div class="kpi-lbl">إجازات معتمدة</div><div class="kpi-val c-green" id="kpi-approved-leaves">0</div><div class="kpi-foot" style="text-align:center;">تمت الموافقة عليها</div></div>
            <div class="kpi-card top-red"><div class="kpi-lbl">طلبات مرفوضة</div><div class="kpi-val c-red" id="kpi-rejected-leaves">0</div><div class="kpi-foot" style="text-align:center;">مرفوضة من الإدارة</div></div>
          </div>

          <div class="table-card">
            <div class="table-scroll">
              <table class="prime-tbl">
                <thead>
                  <tr>
                    <th>رقم الموظف</th>
                    <th>اسم الموظف</th>
                    <th>نوع الإجازة</th>
                    <th>من تاريخ</th>
                    <th>إلى تاريخ</th>
                    <th>المدة</th>
                    <th>الحالة</th>
                    <th>الإجراء</th>
                  </tr>
                </thead>
                <tbody id="tbody-leaves">
                  <tr><td colspan="8" class="empty-state-cell">لا توجد طلبات إجازة مسجلة حالياً</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- VIEW 6: السلف والقروض (LOANS) -->
        <section id="view-loans" class="view-screen" data-filter-scope>
          <div class="page-header">
            <div class="title-block">
              <div class="title-row"><span class="accent-bar"></span><h1 class="page-h1">السلف والقروض</h1></div>
              <div class="page-sub">تسجيل سلف الموظفين وجدولة الأقساط الشهرية المستقطعة تلقائياً في مسير الرواتب</div>
            </div>
            <div class="header-actions">
              <button type="button" class="btn btn-green" id="btn-add-loan" data-module="hr_payroll" data-action="can_create">+ إضافة سلفة جديدة</button>
            </div>
          </div>

          <div class="filter-bar">
            <div class="search-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
              <input type="text" class="ctrl-input js-search" placeholder="ابحث باسم الموظف أو الرقم الوظيفي..." />
            </div>
            <button type="button" class="btn btn-outline js-clear-filters">مسح البحث</button>
          </div>

          <div class="table-card">
            <div class="table-scroll">
              <table class="prime-tbl">
                <thead>
                  <tr>
                    <th>الرقم</th>
                    <th>اسم الموظف</th>
                    <th>إجمالي السلفة</th>
                    <th>القسط الشهري</th>
                    <th>الرصيد المتبقي</th>
                    <th>شهر البداية</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody id="tbody-loans">
                  <tr><td colspan="7" class="empty-state-cell">لا توجد سلف مسجلة حالياً</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- VIEW 7: مسير الرواتب وحماية الأجور (PAYROLL & WPS) -->
        <section id="view-payroll" class="view-screen" data-filter-scope>
          <div class="page-header">
            <div class="title-block">
              <div class="title-row"><span class="accent-bar"></span><h1 class="page-h1">مسير الرواتب وحماية الأجور (WPS)</h1></div>
              <div class="page-sub" id="payroll-summary-sub">احتساب مسير الرواتب الشهري والتأمينات الاجتماعية والسلف وتصدير ملف البنك</div>
            </div>
            <div class="header-actions">
              <select id="payroll-run-select" class="ctrl-select" title="اختر مسير شهر سابق"></select>
              <input id="payroll-month-input" type="month" class="ctrl-input" value="2026-12" />
              <button type="button" class="btn btn-green" id="btn-gen-payroll" data-module="hr_payroll" data-action="can_create">احتساب مسير الشهر</button>
              <button type="button" class="btn btn-amber" id="btn-approve-payroll" data-module="hr_payroll" data-action="can_approve">اعتماد المسير</button>
              <button type="button" class="btn btn-outline" id="btn-export-wps" data-module="hr_payroll" data-action="can_export">تصدير WPS CSV</button>
            </div>
          </div>

          <div class="filter-bar">
            <div class="search-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
              <input type="text" class="ctrl-input js-search" placeholder="ابحث باسم الموظف أو الرقم..." />
            </div>
            <button type="button" class="btn btn-outline js-clear-filters">مسح البحث</button>
          </div>

          <div class="table-card">
            <div class="table-scroll">
              <table class="prime-tbl">
                <thead>
                  <tr>
                    <th>الرقم</th>
                    <th>اسم الموظف</th>
                    <th>الأساسي</th>
                    <th>السكن</th>
                    <th>النقل</th>
                    <th>الإضافي</th>
                    <th>حسم GOSI</th>
                    <th>غياب وسلف</th>
                    <th>صافي الراتب (ر.س)</th>
                    <th>قسيمة الراتب</th>
                  </tr>
                </thead>
                <tbody id="tbody-payroll">
                  <tr><td colspan="10" class="empty-state-cell">اختر الشهر واضغط "احتساب مسير الشهر" لتوليد مسير الرواتب من بيانات الموظفين</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- VIEW 8: مكافأة نهاية الخدمة (SAUDI LABOR LAW EOSB CALCULATOR) -->
        <section id="view-eosb" class="view-screen">
          <div class="page-header">
            <div class="title-block">
              <div class="title-row"><span class="accent-bar"></span><h1 class="page-h1">حاسبة مكافأة نهاية الخدمة (نظام العمل السعودي)</h1></div>
              <div class="page-sub">احتساب مستحقات نهاية الخدمة وفق المادتين 84 و 85 من نظام العمل السعودي</div>
            </div>
          </div>

          <div class="cards-grid-2">
            <div class="panel-box">
              <div class="panel-head">
                <div class="panel-title-wrap"><span class="gold-strip"></span><h2 class="panel-title">بيانات الخدمة والراتب</h2></div>
              </div>
              <div class="form-grid-2">
                <div class="field-grp" style="grid-column:span 2;">
                  <label class="field-lbl">اختيار موظف مسجل (اختياري للتعبئة التلقائية)</label>
                  <select id="eosb-emp-select" class="ctrl-select" style="width:100%;">
                    <option value="">— إدخال يدوي —</option>
                  </select>
                </div>
                <div class="field-grp">
                  <label class="field-lbl">سبب انتهاء العلاقة العمالية</label>
                  <select id="eosb-reason" class="ctrl-select" style="width:100%;">
                    <option value="termination">انتهاء العقد / إنهاء من صاحب العمل (مادة 84 - كامل)</option>
                    <option value="resignation">استقالة العامل (مادة 85)</option>
                    <option value="article80">فصل بموجب المادة 80 (بدون مكافأة)</option>
                  </select>
                </div>
                <div class="field-grp">
                  <label class="field-lbl">الراتب الفعلي الأخير الشامل (ر.س)</label>
                  <input id="eosb-salary" type="number" class="ctrl-input" value="10000" min="0" />
                </div>
                <div class="field-grp">
                  <label class="field-lbl">تاريخ بداية الخدمة</label>
                  <input id="eosb-start" type="date" class="ctrl-input" value="2021-01-01" />
                </div>
                <div class="field-grp">
                  <label class="field-lbl">تاريخ نهاية الخدمة</label>
                  <input id="eosb-end" type="date" class="ctrl-input" value="2026-12-12" />
                </div>
              </div>
              <button type="button" id="btn-calc-eosb" class="btn btn-green" style="width:100%;margin-top:6px;">احتساب مكافأة نهاية الخدمة</button>
            </div>

            <div class="panel-box">
              <div class="panel-head">
                <div class="panel-title-wrap"><span class="gold-strip"></span><h2 class="panel-title">نتيجة الاحتساب النظامي</h2></div>
                <span class="badge b-green" id="eosb-years-badge">0 سنة</span>
              </div>
              <div id="eosb-result-box" class="drawer-kv-list">
                <div class="drawer-kv"><span>مدة الخدمة الفعلية</span><span id="eosb-res-duration">—</span></div>
                <div class="drawer-kv"><span>مكافأة أول 5 سنوات (نصف راتب/سنة)</span><span id="eosb-res-first5">0.00 ر.س</span></div>
                <div class="drawer-kv"><span>مكافأة ما زاد عن 5 سنوات (راتب كامل/سنة)</span><span id="eosb-res-after5">0.00 ر.س</span></div>
                <div class="drawer-kv"><span>نسبة الاستحقاق (حسب السبب)</span><span id="eosb-res-ratio">100%</span></div>
                <div class="drawer-kv" style="border-bottom:none;padding-top:6px;">
                  <span style="font-size:14px;color:var(--prime-green-dark);">صافي المكافأة المستحقة</span>
                  <span id="eosb-res-total" style="font-size:19px;color:var(--prime-green);font-weight:900;">0.00 ر.س</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- VIEW 9: الإعدادات (SETTINGS & DB WIPE) -->
        <section id="view-settings" class="view-screen">
          <div class="page-header">
            <div class="title-block">
              <div class="title-row"><span class="accent-bar"></span><h1 class="page-h1">الإعدادات والصلاحيات</h1></div>
              <div class="page-sub">إعدادات المنشأة وسياسات التأمينات الاجتماعية وأدوات الاختبار</div>
            </div>
            <div class="header-actions">
              <button type="button" class="btn btn-green" id="btn-save-settings">حفظ الإعدادات</button>
            </div>
          </div>

          <div class="cards-grid-2">
            <div class="panel-box">
              <div class="panel-head">
                <div class="panel-title-wrap"><span class="gold-strip"></span><h2 class="panel-title">بيانات المنشأة والدوام</h2></div>
              </div>
              <div class="form-grid-2">
                <div class="field-grp">
                  <label class="field-lbl">اسم المنشأة</label>
                  <input type="text" class="ctrl-input" value="شركة برايم للتجارة" />
                </div>
                <div class="field-grp">
                  <label class="field-lbl">الرقم الموحد / السجل</label>
                  <input type="text" class="ctrl-input" value="7019482310" />
                </div>
                <div class="field-grp">
                  <label class="field-lbl">بداية الدوام الرسمي</label>
                  <input type="text" class="ctrl-input" value="08:00 ص" />
                </div>
                <div class="field-grp">
                  <label class="field-lbl">نهاية الدوام الرسمي</label>
                  <input type="text" class="ctrl-input" value="04:00 م" />
                </div>
              </div>
            </div>

            <div class="panel-box">
              <div class="panel-head">
                <div class="panel-title-wrap"><span class="gold-strip"></span><h2 class="panel-title">السياسات والتنبيهات الآلية</h2></div>
              </div>
              <div style="display:flex; flex-direction:column; gap:10px;">
                <div class="toggle-row">
                  <div>
                    <div class="row-main">استقطاع التأمينات الاجتماعية (GOSI)</div>
                    <div class="row-sub">احتساب 9.75% للموظف السعودي و 2% أخطار مهنية للمقيم تلقائياً</div>
                  </div>
                  <input type="checkbox" class="toggle-switch" checked />
                </div>
                <div class="toggle-row">
                  <div>
                    <div class="row-main">تنبيهات انتهاء العقود والإقامات</div>
                    <div class="row-sub">إرسال تنبيه عاجل قبل 60 يوماً من تاريخ الانتهاء</div>
                  </div>
                  <input type="checkbox" class="toggle-switch" checked />
                </div>
              </div>
            </div>
          </div>

          <!-- TEMPORARY TESTING DATABASE WIPE CARD -->
          <div class="danger-zone-panel">
            <div class="panel-title-wrap">
              <span class="gold-strip" style="background:var(--prime-danger);"></span>
              <h2 class="panel-title" style="color:var(--prime-danger);">مسح بيانات قاعدة البيانات (وضع الاختبار)</h2>
            </div>
            <p class="row-sub" style="color:#7F1D1D;font-size:12.5px;">
              يقوم هذا الزر بمسح جميع سجلات الموظفين والعقود والوثائق والحضور والإجازات والسلف ومسيرات الرواتب من قاعدة البيانات السحابية فوراً لأغراض الاختبار.
            </p>
            <div>
              <button type="button" id="btn-wipe-db" class="btn btn-danger">مسح جميع البيانات الآن (Wipe Database)</button>
            </div>
          </div>
        </section>

      </main>
    </div>
  </div>

  <!-- ========================================================================
       5. MODAL DIALOG & TOAST NOTIFICATION
       ======================================================================== -->
  <div id="prime-modal" class="modal-backdrop" role="dialog" aria-modal="true">
    <div class="modal-card">
      <div class="modal-head">
        <div id="prime-modal-title" class="modal-title">إجراء</div>
        <button type="button" id="prime-modal-close" class="modal-x" title="إغلاق">×</button>
      </div>
      <div id="prime-modal-body" class="modal-body"></div>
      <div id="prime-modal-foot" class="modal-foot">
        <button type="button" id="prime-modal-cancel" class="btn btn-outline">إلغاء</button>
        <button type="button" id="prime-modal-confirm" class="btn btn-green">حفظ وتأكيد</button>
      </div>
    </div>
  </div>

  <div id="prime-toast" class="toast-box"></div>

  <!-- ========================================================================
       6. API CLIENT (EXTERNAL ./api.js + INLINE FALLBACK)
       ======================================================================== -->
  <script src="./api.js"></script>
  <script>
    if (typeof window.PrimeAPI === 'undefined') {
      window.PrimeAPI = (() => {
        const BASE_URL = 'https://prime-api.real-abo3abd.workers.dev';
        const TOKEN_KEY = 'prime_hr_token';
        const USER_KEY = 'prime_hr_user';

        function getToken() { return localStorage.getItem(TOKEN_KEY); }
        function getUser() { try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; } }
        function setSession(token, user) { localStorage.setItem(TOKEN_KEY, token); localStorage.setItem(USER_KEY, JSON.stringify(user)); }
        function clearSession() { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); }
        function can(moduleKey, action = 'can_view') {
          const user = getUser();
          if (!user) return false;
          if (user.role_key === 'admin') return true;
          const perm = (user.permissions || []).find(p => p.module_key === moduleKey);
          return Boolean(perm && perm[action]);
        }
        async function request(path, options = {}) {
          const token = getToken();
          const headers = { ...(options.headers || {}) };
          if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
          if (token) headers['Authorization'] = `Bearer ${token}`;
          const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
          if (res.status === 401 && path !== '/api/auth/login') {
            clearSession();
            window.dispatchEvent(new Event('prime:unauthorized'));
            throw new Error('انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً');
          }
          return res;
        }
        async function json(path, options = {}) {
          const res = await request(path, options);
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || `خطأ من الخادم (${res.status})`);
          return data;
        }
        async function login(username, password) {
          const data = await json('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
          setSession(data.token, data.user);
          return data.user;
        }
        async function download(path, filename) {
          const res = await request(path);
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || 'فشل تحميل الملف');
          }
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        }
        return { BASE_URL, getToken, getUser, setSession, clearSession, can, request, json, login, download };
      })();
    }
  </script>

  <!-- ========================================================================
       7. APPLICATION STATE, SINGLE-BOOTSTRAP ENGINE & 1-REQUEST MUTATIONS
       ======================================================================== -->
  <script>
    (function () {
      // Single Source of Truth in Memory
      const state = {
        employees: [],
        documents: [],
        attendance: [],
        leaves: [],
        loans: [],
        runs: [],
        departments: [],
        payrollItems: {}, // runId -> items[]
        selectedEmployeeId: null,
        selectedRunId: null
      };

      const TODAY_STR = '2026-12-12';
      const dateSub = document.getElementById('dash-date-sub');
      if (dateSub) dateSub.textContent = `نظام الموارد البشرية — برايم • ${TODAY_STR.replace(/-/g, '/')}`;

      // ----------------------------------------------------------------------
      // G. 1-REQUEST MUTATIONS & BULK EXCEL IMPORT (FIRST SHEET ONLY)
      // ----------------------------------------------------------------------

      // 1. Select Employee Row -> Detail Drawer
      document.getElementById('tbody-employees')?.addEventListener('click', (e) => {
        const tr = e.target.closest('tr[data-id]');
        if (!tr) return;
        state.selectedEmployeeId = tr.dataset.id;
        renderEmployees();
      });

      // 2. Add Employee Modal (1-request POST -> unshift to state.employees)
      function openAddEmployeeModal() {
        openModal({
          title: 'إضافة موظف وعقد جديد',
          bodyHtml: `
            <div class="form-grid-2">
              <div class="field-grp"><label class="field-lbl">الرقم الوظيفي *</label><input id="new-emp-code" type="text" class="ctrl-input" placeholder="EMP-1001" /></div>
              <div class="field-grp"><label class="field-lbl">اسم الموظف الكامل *</label><input id="new-emp-name" type="text" class="ctrl-input" placeholder="مثال: طارق عبدالعزيز الزهراني" /></div>
              <div class="field-grp"><label class="field-lbl">رقم الهوية / الإقامة (10 أرقام) *</label><input id="new-emp-nid" type="text" maxlength="10" class="ctrl-input" placeholder="10XXXXXXXX" /></div>
              <div class="field-grp"><label class="field-lbl">الجنسية *</label><select id="new-emp-nat" class="ctrl-select" style="width:100%"><option value="saudi">سعودي</option><option value="non_saudi">مقيم</option></select></div>
              <div class="field-grp"><label class="field-lbl">تاريخ المباشرة *</label><input id="new-emp-hire" type="date" class="ctrl-input" value="${TODAY_STR}" /></div>
              <div class="field-grp"><label class="field-lbl">نهاية العقد</label><input id="new-emp-end" type="date" class="ctrl-input" value="2027-12-11" /></div>
              <div class="field-grp"><label class="field-lbl">المسمى الوظيفي</label><input id="new-emp-role" type="text" class="ctrl-input" placeholder="مثال: محاسب أول" /></div>
              <div class="field-grp"><label class="field-lbl">الراتب الأساسي (ر.س)</label><input id="new-emp-basic" type="number" class="ctrl-input" value="0" /></div>
              <div class="field-grp"><label class="field-lbl">بدل السكن (ر.س)</label><input id="new-emp-housing" type="number" class="ctrl-input" value="0" /></div>
              <div class="field-grp"><label class="field-lbl">بدل النقل (ر.س)</label><input id="new-emp-transport" type="number" class="ctrl-input" value="0" /></div>
              <div class="field-grp"><label class="field-lbl">البنك</label><input id="new-emp-bank" type="text" class="ctrl-input" placeholder="Al Rajhi" /></div>
              <div class="field-grp"><label class="field-lbl">الآيبان (SA + 22 خانة)</label><input id="new-emp-iban" type="text" maxlength="24" class="ctrl-input" placeholder="SA0000000000000000000000" /></div>
            </div>`,
          confirmText: 'حفظ الموظف',
          onConfirm: async () => {
            try {
              const res = await PrimeAPI.json('/api/hr/employees', {
                method: 'POST',
                body: JSON.stringify({
                  emp_code: document.getElementById('new-emp-code').value,
                  full_name_ar: document.getElementById('new-emp-name').value,
                  national_id: document.getElementById('new-emp-nid').value,
                  nationality_type: document.getElementById('new-emp-nat').value,
                  hire_date: document.getElementById('new-emp-hire').value,
                  contract_end_date: document.getElementById('new-emp-end').value || null,
                  job_title_ar: document.getElementById('new-emp-role').value,
                  basic_salary: Number(document.getElementById('new-emp-basic').value || 0),
                  housing_allowance: Number(document.getElementById('new-emp-housing').value || 0),
                  transport_allowance: Number(document.getElementById('new-emp-transport').value || 0),
                  bank_name: document.getElementById('new-emp-bank').value || null,
                  iban: document.getElementById('new-emp-iban').value || null
                })
              });
              if (res.employee) {
                state.employees.unshift(res.employee);
                state.selectedEmployeeId = res.employee.id;
                renderEmployees();
                renderDashboard();
              }
              markSynced('تم حفظ الموظف والعقد بنجاح');
              switchView('view-employees');
            } catch (err) {
              showToast(err.message);
              return true;
            }
          }
        });
      }

      document.getElementById('btn-dash-add-emp')?.addEventListener('click', openAddEmployeeModal);
      document.getElementById('btn-emp-add')?.addEventListener('click', openAddEmployeeModal);

      // 2B. Bulk Excel Import (Reads ONLY 1st Sheet & Auto-Fills Missing Fields)
      function normalizeArabicDigits(str) {
        return String(str ?? '')
          .replace(/[٠-٩]/g, d => '0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)])
          .replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
      }

      function parseExcelDateToISO(val, fallbackISO) {
        if (val === null || val === undefined || val === '') return fallbackISO;
        if (typeof val === 'number' && val > 20000 && val < 90000) {
          const utcDays = Math.floor(val - 25569);
          const d = new Date(utcDays * 86400 * 1000);
          if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
        }
        const cleaned = normalizeArabicDigits(val).trim();
        const isoMatch = cleaned.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
        if (isoMatch) {
          return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
        }
        const dmyMatch = cleaned.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
        if (dmyMatch) {
          return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
        }
        return fallbackISO;
      }

      function parseFirstExcelSheet(arrayBuffer) {
        if (typeof XLSX === 'undefined') {
          throw new Error('مكتبة قراءة الإكسل قيد التحميل، يرجى المحاولة بعد ثوانٍ');
        }
        const wb = XLSX.read(arrayBuffer, { type: 'array' });
        const firstSheetName = wb.SheetNames[0];
        if (!firstSheetName) throw new Error('ملف الإكسل فارغ ولا يحتوي على أوراق عمل');

        const sheet = wb.Sheets[firstSheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
        if (!rows.length) throw new Error('الورقة الأولى في ملف الإكسل فارغة');

        // Auto-detect header row (looks for الاسم / الجنسية / الاقامة / التسلسل)
        let headerRowIdx = 0;
        for (let r = 0; r < Math.min(rows.length, 8); r++) {
          const joined = rows[r].map(c => String(c || '')).join(' ');
          if (joined.includes('الاسم') || joined.includes('الجنسية') || joined.includes('الاقامة') || joined.includes('الإقامة')) {
            headerRowIdx = r;
            break;
          }
        }
        if (headerRowIdx === 0 && rows.length > 1 && String(rows[0][0] || '').trim() === '=') {
          headerRowIdx = 1;
        }

        const headers = rows[headerRowIdx].map(h => String(h || '').trim());
        const findCol = (keywords, fallbackIdx) => {
          const idx = headers.findIndex(h => keywords.some(k => h.includes(k)));
          return idx >= 0 ? idx : fallbackIdx;
        };

        const colSeq    = findCol(['التسلسل', 'الرقم'], 0);
        const colName   = findCol(['الاسم'], 1);
        const colNat    = findCol(['الجنسية'], 2);
        const colId     = findCol(['الاقامة', 'الإقامة', 'الهوية'], 3);
        const colRole   = findCol(['طبيعة العمل', 'المسمى'], 4);
        const colIqJob  = findCol(['المهنة'], 5);
        const colHire   = findCol(['المباشرة', 'التعيين'], 6);
        const colIqExp  = findCol(['انتهاء الاقامة', 'انتهاء الإقامة', 'الانتهاء'], 7);
        const colMobile = findCol(['الجوال', 'الهاتف'], 8);
        const colSalary = findCol(['الراتب'], 9);

        const defaultHire = new Date().toISOString().slice(0, 10);
        const stamp4 = Date.now().toString().slice(-4);
        const usedIds = new Set(state.employees.map(e => String(e.national_id || e.id_number || '')));
        const usedCodes = new Set(state.employees.map(e => String(e.emp_code || '')));
        const parsed = [];

        for (let r = headerRowIdx + 1; r < rows.length; r++) {
          const row = rows[r];
          if (!row || row.every(cell => String(cell ?? '').trim() === '')) continue;

          const rawSeq = normalizeArabicDigits(row[colSeq]).trim();
          const seqNum = parseInt(rawSeq, 10) || (parsed.length + 1);

          let empCode = rawSeq ? `EMP-${String(seqNum).padStart(3, '0')}` : `EMP-${stamp4}-${parsed.length + 1}`;
          if (usedCodes.has(empCode)) empCode = `${empCode}-${r}`;
          usedCodes.add(empCode);

          const rawName = String(row[colName] ?? '').trim();
          const fullName = rawName || `موظف غير مسمى (${seqNum})`;

          const rawNat = String(row[colNat] ?? '').trim();
          const nationalityType = rawNat.includes('سعود') ? 'saudi' : 'non_saudi';

          // Extract valid 10-digit Saudi ID/Iqama starting with 1 or 2; otherwise synthesize safe fallback
          const rawIdText = normalizeArabicDigits(row[colId]).trim();
          const idMatch = rawIdText.match(/[12]\d{9}/);
          let validId = idMatch ? idMatch[0] : '';
          if (!validId || usedIds.has(validId)) {
            const prefix = nationalityType === 'saudi' ? '19' : '29';
            let candidate = `${prefix}${stamp4}${String(seqNum).padStart(4, '0')}`.slice(0, 10);
            while (usedIds.has(candidate)) {
              candidate = `${prefix}${Math.floor(10000000 + Math.random() * 89999999)}`;
            }
            validId = candidate;
          }
          usedIds.add(validId);

          const roleA = String(row[colRole] ?? '').trim();
          const roleB = String(row[colIqJob] ?? '').trim();
          const jobTitle = roleA || roleB || 'موظف / عامل';

          const hireDate = parseExcelDateToISO(row[colHire], defaultHire);
          const iqamaExpiry = parseExcelDateToISO(row[colIqExp], '');

          // Normalize Saudi mobile (5XXXXXXXX -> 05XXXXXXXX, else 0500000000)
          const mobDigits = normalizeArabicDigits(row[colMobile]).replace(/\D/g, '');
          let mobile = '0500000000';
          if (mobDigits.length === 9 && mobDigits.startsWith('5')) mobile = `0${mobDigits}`;
          else if (mobDigits.length === 10 && mobDigits.startsWith('05')) mobile = mobDigits;
          else if (mobDigits.startsWith('9665') && mobDigits.length >= 12) mobile = `0${mobDigits.slice(3, 12)}`;

          const rawSalaryStr = normalizeArabicDigits(row[colSalary]).replace(/[^\d.]/g, '');
          const basicSalary = Number(rawSalaryStr) || 0;

          parsed.push({
            emp_code: empCode,
            full_name_ar: fullName,
            national_id: validId,
            nationality_type: nationalityType,
            hire_date: hireDate,
            contract_end_date: null,
            job_title_ar: jobTitle,
            mobile,
            basic_salary: basicSalary,
            housing_allowance: 0,
            transport_allowance: 0,
            other_allowances: 0,
            bank_name: null,
            iban: null,
            _iqama_expiry: iqamaExpiry,
            _raw_id_note: rawIdText && !idMatch ? rawIdText : ''
          });
        }

        if (!parsed.length) throw new Error('لم يتم العثور على صفوف موظفين صالحة في الورقة الأولى');
        return { sheetName: firstSheetName, employees: parsed };
      }

      function openExcelImportModal() {
        let parsedRows = [];

        openModal({
          title: 'استيراد الموظفين من ملف إكسل (الورقة الأولى فقط)',
          confirmText: 'بدء استيراد الموظفين',
          bodyHtml: `
            <div class="excel-dropzone" id="excel-dropzone">
              <div style="font-size:24px;margin-bottom:4px;">📊</div>
              <div style="font-weight:800;color:var(--prime-green-dark);">اضغط لاختيار ملف إكسل أو اسحبه هنا (.xlsx / .xls / .csv)</div>
              <div class="field-hint" style="margin-top:4px;">يتم قراءة <strong>الورقة الأولى فقط</strong> وتعبئة أي حقول ناقصة أو غير رقمية تلقائياً بالقيم الافتراضية (0 أو تاريخ اليوم).</div>
              <input id="excel-file-input" type="file" accept=".xlsx,.xls,.csv" style="display:none;" />
            </div>

            <div id="excel-preview-area" style="display:none;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span id="excel-summary-text" style="font-weight:800;color:var(--prime-green);font-size:12.5px;"></span>
                <span class="badge b-green" id="excel-sheet-badge">الورقة الأولى</span>
              </div>
              <div class="table-card" style="max-height:220px;overflow:auto;">
                <table class="prime-tbl" style="font-size:11.5px;">
                  <thead>
                    <tr>
                      <th>الرقم</th>
                      <th>الاسم</th>
                      <th>الجنسية</th>
                      <th>الهوية / الإقامة</th>
                      <th>المسمى</th>
                      <th>المباشرة</th>
                      <th>الراتب</th>
                    </tr>
                  </thead>
                  <tbody id="excel-preview-tbody"></tbody>
                </table>
              </div>
              <div id="excel-progress-box" style="display:none;">
                <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;">
                  <span id="excel-progress-label">جاري استيراد الموظفين...</span>
                  <span id="excel-progress-pct">0%</span>
                </div>
                <div class="excel-progress-wrap"><div id="excel-progress-bar" class="excel-progress-bar"></div></div>
              </div>
            </div>`,
          onReady: () => {
            const dropzone = document.getElementById('excel-dropzone');
            const fileInput = document.getElementById('excel-file-input');

            const handleFile = async (file) => {
              if (!file) return;
              try {
                const buf = await file.arrayBuffer();
                const result = parseFirstExcelSheet(buf);
                parsedRows = result.employees;

                document.getElementById('excel-preview-area').style.display = 'flex';
                document.getElementById('excel-sheet-badge').textContent = result.sheetName;
                document.getElementById('excel-summary-text').textContent = `تم تجهيز ${parsedRows.length} موظف للاستيراد من الورقة الأولى`;

                document.getElementById('excel-preview-tbody').innerHTML = parsedRows.slice(0, 12).map(emp => `
                  <tr>
                    <td class="td-bold">${emp.emp_code}</td>
                    <td class="td-bold">${emp.full_name_ar}</td>
                    <td>${emp.nationality_type === 'saudi' ? 'سعودي' : 'مقيم'}</td>
                    <td>${emp.national_id}</td>
                    <td>${emp.job_title_ar}</td>
                    <td>${emp.hire_date}</td>
                    <td class="td-bold">${emp.basic_salary.toLocaleString()}</td>
                  </tr>`).join('') + (parsedRows.length > 12 ? `<tr><td colspan="7" class="field-hint">... وعدد ${parsedRows.length - 12} موظف آخرين</td></tr>` : '');
              } catch (err) {
                parsedRows = [];
                document.getElementById('excel-preview-area').style.display = 'none';
                showToast(err.message);
              }
            };

            dropzone?.addEventListener('click', () => fileInput?.click());
            fileInput?.addEventListener('change', (e) => handleFile(e.target.files?.[0]));
            dropzone?.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-dragover'); });
            dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
            dropzone?.addEventListener('drop', (e) => {
              e.preventDefault();
              dropzone.classList.remove('is-dragover');
              handleFile(e.dataTransfer?.files?.[0]);
            });
          },
          onConfirm: async () => {
            if (!parsedRows.length) {
              showToast('يرجى اختيار ملف إكسل أولاً');
              return true;
            }

            const progBox = document.getElementById('excel-progress-box');
            const progBar = document.getElementById('excel-progress-bar');
            const progPct = document.getElementById('excel-progress-pct');
            const progLbl = document.getElementById('excel-progress-label');
            progBox.style.display = 'block';

            let addedCount = 0;
            let failedCount = 0;

            for (let i = 0; i < parsedRows.length; i++) {
              const emp = parsedRows[i];
              const pct = Math.round(((i + 1) / parsedRows.length) * 100);
              progBar.style.width = `${pct}%`;
              progPct.textContent = `${pct}%`;
              progLbl.textContent = `جاري استيراد (${i + 1} من ${parsedRows.length}): ${emp.full_name_ar}`;

              try {
                const res = await PrimeAPI.json('/api/hr/employees', {
                  method: 'POST',
                  body: JSON.stringify(emp)
                });
                if (res.employee) {
                  state.employees.unshift(res.employee);
                  addedCount++;
                }
              } catch {
                failedCount++;
              }
            }

            renderEmployees();
            renderDashboard();
            switchView('view-employees');
            markSynced(`تم استيراد ${addedCount} موظف بنجاح${failedCount ? ` (تعذر استيراد ${failedCount} صف مكرر)` : ''}`);
          }
        });
      }

      document.getElementById('btn-dash-import-excel')?.addEventListener('click', openExcelImportModal);
      document.getElementById('btn-emp-import-excel')?.addEventListener('click', openExcelImportModal);

      // 3. Renew Contract Modal (1-request PATCH -> in-place update)
      document.getElementById('btn-renew-contract')?.addEventListener('click', () => {
        const emp = state.employees.find(x => String(x.id) === String(state.selectedEmployeeId));
        if (!emp || !emp.contract_id) return showToast('لا يوجد عقد نشط لهذا الموظف');
        openModal({
          title: `تجديد عقد: ${emp.full_name_ar}`,
          bodyHtml: `
            <div class="field-grp">
              <label class="field-lbl">تاريخ انتهاء العقد الجديد *</label>
              <input id="renew-end-date" type="date" class="ctrl-input" value="2028-12-31" />
            </div>`,
          confirmText: 'تجديد العقد',
          onConfirm: async () => {
            try {
              const end_date = document.getElementById('renew-end-date').value;
              await PrimeAPI.json(`/api/hr/contracts/${emp.contract_id}/renew`, {
                method: 'PATCH',
                body: JSON.stringify({ end_date })
              });
              emp.contract_end = end_date;
              renderEmployees();
              renderDashboard();
              markSynced('تم تجديد العقد بنجاح');
            } catch (err) {
              showToast(err.message);
              return true;
            }
          }
        });
      });

      // Jump from Employee Drawer to EOSB Calculator
      document.getElementById('btn-calc-emp-eosb')?.addEventListener('click', () => {
        const emp = state.employees.find(x => String(x.id) === String(state.selectedEmployeeId));
        if (!emp) return;
        document.getElementById('eosb-emp-select').value = String(emp.id);
        document.getElementById('eosb-salary').value = String(calcEmpGross(emp));
        document.getElementById('eosb-start').value = emp.hire_date;
        document.getElementById('eosb-end').value = TODAY_STR;
        calculateEOSB();
        switchView('view-eosb');
      });

      // 4. Add Document Modal (1-request POST -> unshift to state.documents)
      document.getElementById('btn-add-doc')?.addEventListener('click', () => {
        if (!state.employees.length) return showToast('أضف موظفاً أولاً');
        const opts = state.employees.map(e => `<option value="${e.id}">${e.emp_code} - ${e.full_name_ar}</option>`).join('');
        openModal({
          title: 'إضافة وثيقة / إقامة موظف',
          bodyHtml: `
            <div class="form-grid-2">
              <div class="field-grp"><label class="field-lbl">الموظف *</label><select id="doc-emp" class="ctrl-select" style="width:100%">${opts}</select></div>
              <div class="field-grp"><label class="field-lbl">نوع الوثيقة *</label><select id="doc-type" class="ctrl-select" style="width:100%"><option value="iqama">إقامة</option><option value="national_id">هوية وطنية</option><option value="passport">جواز سفر</option><option value="medical_insurance">تأمين طبي</option><option value="work_permit">رخصة عمل</option></select></div>
              <div class="field-grp"><label class="field-lbl">رقم الوثيقة</label><input id="doc-num" type="text" class="ctrl-input" /></div>
              <div class="field-grp"><label class="field-lbl">تاريخ الانتهاء *</label><input id="doc-exp" type="date" class="ctrl-input" value="2027-01-10" /></div>
            </div>`,
          onConfirm: async () => {
            try {
              const empId = document.getElementById('doc-emp').value;
              const res = await PrimeAPI.json(`/api/hr/employees/${empId}/documents`, {
                method: 'POST',
                body: JSON.stringify({
                  doc_type: document.getElementById('doc-type').value,
                  doc_number: document.getElementById('doc-num').value || null,
                  expiry_date: document.getElementById('doc-exp').value
                })
              });
              if (res.document) {
                state.documents.unshift(res.document);
                renderDocuments();
                renderDashboard();
              }
              markSynced('تم حفظ الوثيقة بطلب واحد');
            } catch (err) {
              showToast(err.message);
              return true;
            }
          }
        });
      });

      // 5. Log Attendance Modal (1-request POST -> upsert state.attendance)
      document.getElementById('btn-add-attendance')?.addEventListener('click', () => {
        if (!state.employees.length) return showToast('أضف موظفاً أولاً');
        const opts = state.employees.map(e => `<option value="${e.id}">${e.emp_code} - ${e.full_name_ar}</option>`).join('');
        openModal({
          title: 'تسجيل حركة حضور / ساعات إضافية',
          bodyHtml: `
            <div class="form-grid-2">
              <div class="field-grp"><label class="field-lbl">الموظف *</label><select id="att-emp" class="ctrl-select" style="width:100%">${opts}</select></div>
              <div class="field-grp"><label class="field-lbl">التاريخ *</label><input id="att-date" type="date" class="ctrl-input" value="${TODAY_STR}" /></div>
              <div class="field-grp"><label class="field-lbl">الحالة *</label><select id="att-status" class="ctrl-select" style="width:100%"><option value="present">حاضر</option><option value="late">متأخر</option><option value="absent">غائب (بدون عذر)</option></select></div>
              <div class="field-grp"><label class="field-lbl">ساعات الإضافي (1.5x)</label><input id="att-ot" type="number" step="0.5" class="ctrl-input" value="0" /></div>
              <div class="field-grp"><label class="field-lbl">وقت الحضور</label><input id="att-in" type="time" class="ctrl-input" value="08:00" /></div>
              <div class="field-grp"><label class="field-lbl">وقت الانصراف</label><input id="att-out" type="time" class="ctrl-input" value="16:00" /></div>
            </div>`,
          onConfirm: async () => {
            try {
              const res = await PrimeAPI.json('/api/hr/attendance', {
                method: 'POST',
                body: JSON.stringify({
                  employee_id: Number(document.getElementById('att-emp').value),
                  work_date: document.getElementById('att-date').value,
                  status: document.getElementById('att-status').value,
                  check_in: document.getElementById('att-in').value || null,
                  check_out: document.getElementById('att-out').value || null,
                  overtime_hours: Number(document.getElementById('att-ot').value || 0)
                })
              });
              if (res.record) {
                const idx = state.attendance.findIndex(x => String(x.employee_id) === String(res.record.employee_id) && x.work_date === res.record.work_date);
                if (idx >= 0) state.attendance[idx] = res.record;
                else state.attendance.unshift(res.record);
                renderAttendance();
              }
              markSynced('تم حفظ سجل الحضور بطلب واحد');
            } catch (err) {
              showToast(err.message);
              return true;
            }
          }
        });
      });

      // 6. Request & Approve/Reject Leave (1-request POST / PATCH)
      document.getElementById('btn-add-leave')?.addEventListener('click', () => {
        if (!state.employees.length) return showToast('أضف موظفاً أولاً');
        const opts = state.employees.map(e => `<option value="${e.id}">${e.emp_code} - ${e.full_name_ar}</option>`).join('');
        openModal({
          title: 'تسجيل طلب إجازة جديد',
          bodyHtml: `
            <div class="form-grid-2">
              <div class="field-grp"><label class="field-lbl">الموظف *</label><select id="lv-emp" class="ctrl-select" style="width:100%">${opts}</select></div>
              <div class="field-grp"><label class="field-lbl">نوع الإجازة *</label><select id="lv-type" class="ctrl-select" style="width:100%"><option value="annual">سنوية</option><option value="emergency">اضطرارية</option><option value="sick">مرضية</option><option value="unpaid">بدون راتب</option></select></div>
              <div class="field-grp"><label class="field-lbl">من تاريخ *</label><input id="lv-from" type="date" class="ctrl-input" value="2026-12-20" /></div>
              <div class="field-grp"><label class="field-lbl">إلى تاريخ *</label><input id="lv-to" type="date" class="ctrl-input" value="2026-12-22" /></div>
              <div class="field-grp"><label class="field-lbl">عدد الأيام *</label><input id="lv-days" type="number" class="ctrl-input" value="3" /></div>
            </div>`,
          onConfirm: async () => {
            try {
              const res = await PrimeAPI.json('/api/hr/leaves', {
                method: 'POST',
                body: JSON.stringify({
                  employee_id: Number(document.getElementById('lv-emp').value),
                  leave_type: document.getElementById('lv-type').value,
                  start_date: document.getElementById('lv-from').value,
                  end_date: document.getElementById('lv-to').value,
                  days_count: Number(document.getElementById('lv-days').value || 1)
                })
              });
              if (res.leave) {
                state.leaves.unshift(res.leave);
                renderLeaves();
                renderDashboard();
              }
              markSynced('تم إرسال طلب الإجازة بطلب واحد');
            } catch (err) {
              showToast(err.message);
              return true;
            }
          }
        });
      });

      document.getElementById('tbody-leaves')?.addEventListener('click', async (e) => {
        const btn = e.target.closest('.js-leave-act');
        if (!btn) return;
        btn.disabled = true;
        try {
          const res = await PrimeAPI.json(`/api/hr/leaves/${btn.dataset.id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: btn.dataset.st })
          });
          const lv = state.leaves.find(x => String(x.id) === String(btn.dataset.id));
          if (lv) lv.status = res.status || btn.dataset.st;
          renderLeaves();
          renderDashboard();
          markSynced(btn.dataset.st === 'approved' ? 'تمت الموافقة على الإجازة' : 'تم رفض طلب الإجازة');
        } catch (err) {
          showToast(err.message);
        } finally {
          btn.disabled = false;
        }
      });

      // 7. Create Loan Modal (1-request POST -> unshift to state.loans)
      document.getElementById('btn-add-loan')?.addEventListener('click', () => {
        if (!state.employees.length) return showToast('أضف موظفاً أولاً');
        const opts = state.employees.map(e => `<option value="${e.id}">${e.emp_code} - ${e.full_name_ar}</option>`).join('');
        openModal({
          title: 'تسجيل سلفة / قرض موظف',
          bodyHtml: `
            <div class="form-grid-2">
              <div class="field-grp"><label class="field-lbl">الموظف *</label><select id="ln-emp" class="ctrl-select" style="width:100%">${opts}</select></div>
              <div class="field-grp"><label class="field-lbl">شهر بداية الاستقطاع *</label><input id="ln-month" type="month" class="ctrl-input" value="2026-12" /></div>
              <div class="field-grp"><label class="field-lbl">إجمالي مبلغ السلفة (ر.س) *</label><input id="ln-total" type="number" class="ctrl-input" value="3000" /></div>
              <div class="field-grp"><label class="field-lbl">القسط الشهري (ر.س) *</label><input id="ln-inst" type="number" class="ctrl-input" value="500" /></div>
            </div>`,
          onConfirm: async () => {
            try {
              const res = await PrimeAPI.json('/api/hr/loans', {
                method: 'POST',
                body: JSON.stringify({
                  employee_id: Number(document.getElementById('ln-emp').value),
                  start_month: document.getElementById('ln-month').value,
                  total_amount: Number(document.getElementById('ln-total').value || 0),
                  monthly_installment: Number(document.getElementById('ln-inst').value || 0)
                })
              });
              if (res.loan) {
                state.loans.unshift(res.loan);
                renderLoans();
              }
              markSynced('تم تسجيل السلفة بطلب واحد');
            } catch (err) {
              showToast(err.message);
              return true;
            }
          }
        });
      });

      // 8. Payroll Generation, Approval, Payslip & WPS Export
      document.getElementById('payroll-run-select')?.addEventListener('change', async (e) => {
        state.selectedRunId = e.target.value;
        await renderPayroll();
      });

      document.getElementById('btn-gen-payroll')?.addEventListener('click', async () => {
        const period_month = document.getElementById('payroll-month-input').value;
        try {
          const res = await PrimeAPI.json('/api/hr/payroll/runs/generate', {
            method: 'POST',
            body: JSON.stringify({ period_month })
          });
          if (res.run) {
            const idx = state.runs.findIndex(r => r.id === res.run.id);
            if (idx >= 0) state.runs[idx] = res.run;
            else state.runs.unshift(res.run);
            state.selectedRunId = res.run.id;
            state.payrollItems[res.run.id] = res.items || [];
            await renderPayroll();
          }
          markSynced(`تم احتساب مسير رواتب ${period_month} بطلب واحد`);
        } catch (err) {
          showToast(err.message);
        }
      });

      document.getElementById('btn-approve-payroll')?.addEventListener('click', () => {
        const run = state.runs.find(r => String(r.id) === String(state.selectedRunId));
        if (!run) return showToast('احتسب مسير الشهر أولاً');
        if (run.status === 'approved') return showToast('هذا المسير معتمد مسبقاً');

        openModal({
          title: `اعتماد مسير رواتب ${run.period_month}`,
          bodyHtml: '<p>هل تؤكد اعتماد مسير الرواتب الشهري واستقطاع أقساط السلف النشطة تلقائياً؟</p>',
          confirmText: 'اعتماد الصرف',
          onConfirm: async () => {
            try {
              await PrimeAPI.json(`/api/hr/payroll/runs/${run.id}/approve`, { method: 'POST' });
              run.status = 'approved';

              // Deduct loan installments locally in state.loans
              const items = state.payrollItems[run.id] || [];
              for (const item of items) {
                if (Number(item.loan_deduction) > 0) {
                  const loan = state.loans.find(ln => String(ln.employee_id) === String(item.employee_id) && ln.status === 'active');
                  if (loan) {
                    const rem = Math.max(0, Number(loan.remaining_amount ?? loan.remaining_balance) - Number(item.loan_deduction));
                    loan.remaining_amount = rem;
                    loan.remaining_balance = rem;
                    if (rem === 0) loan.status = 'completed';
                  }
                }
              }

              renderLoans();
              await renderPayroll();
              markSynced('تم اعتماد مسير الرواتب وتحديث أرصدة السلف');
            } catch (err) {
              showToast(err.message);
              return true;
            }
          }
        });
      });

      document.getElementById('btn-export-wps')?.addEventListener('click', async () => {
        const run = state.runs.find(r => String(r.id) === String(state.selectedRunId));
        if (!run) return showToast('لا يوجد مسير رواتب لتصديره');
        try {
          await PrimeAPI.download(`/api/hr/payroll/runs/${run.id}/export-wps`, `WPS-Payroll-${run.period_month}.csv`);
          showToast('تم تصدير ملف حماية الأجور (WPS CSV) بنجاح');
        } catch (err) {
          showToast(err.message);
        }
      });

      // Printable Employee Payslip Modal
      document.getElementById('tbody-payroll')?.addEventListener('click', (e) => {
        const btn = e.target.closest('.js-payslip');
        if (!btn) return;
        const run = state.runs.find(r => String(r.id) === String(state.selectedRunId));
        const items = state.payrollItems[run?.id] || [];
        const item = items.find(x => String(x.employee_id) === btn.dataset.emp);
        if (!run || !item) return;

        const gross = Number(item.basic_salary) + Number(item.housing_allowance) + Number(item.transport_allowance) + Number(item.other_allowance || 0) + Number(item.overtime_amount || 0);
        const ded = Number(item.gosi_employee ?? item.gosi_employee_deduction) + Number(item.absence_deduction || 0) + Number(item.loan_deduction || 0);

        openModal({
          title: `قسيمة راتب — ${run.period_month}`,
          hideConfirm: true,
          bodyHtml: `
            <div class="payslip-box">
              <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--prime-green);padding-bottom:8px;">
                <div>
                  <strong style="font-size:15px;color:var(--prime-green-dark);">شركة برايم للتجارة</strong>
                  <div class="field-hint">قسيمة راتب شهر ${run.period_month}</div>
                </div>
                <span class="badge ${run.status === 'approved' ? 'b-green' : 'b-amber'}">${run.status === 'approved' ? 'معتمد' : 'مسودة'}</span>
              </div>
              <div class="payslip-grid">
                <div><strong>الموظف:</strong> ${item.full_name_ar}</div>
                <div><strong>الرقم الوظيفي:</strong> ${item.emp_code}</div>
                <div><strong>الأساسي:</strong> ${Number(item.basic_salary).toLocaleString()} ر.س</div>
                <div><strong>بدل السكن:</strong> ${Number(item.housing_allowance).toLocaleString()} ر.س</div>
                <div><strong>بدل النقل:</strong> ${Number(item.transport_allowance).toLocaleString()} ر.س</div>
                <div><strong>العمل الإضافي:</strong> ${Number(item.overtime_amount).toLocaleString()} ر.س</div>
                <div><strong>حسم GOSI:</strong> -${Number(item.gosi_employee ?? item.gosi_employee_deduction).toLocaleString()} ر.س</div>
                <div><strong>غياب وسلف:</strong> -${(Number(item.absence_deduction || 0) + Number(item.loan_deduction || 0)).toLocaleString()} ر.س</div>
                <div style="border-top:1px dashed var(--prime-border);padding-top:6px;"><strong>إجمالي الاستحقاق:</strong> ${gross.toLocaleString()} ر.س</div>
                <div style="border-top:1px dashed var(--prime-border);padding-top:6px;"><strong>إجمالي الاستقطاع:</strong> ${ded.toLocaleString()} ر.س</div>
              </div>
              <div style="margin-top:12px;padding:10px;background:var(--prime-green);color:#fff;border-radius:8px;display:flex;justify-content:space-between;font-weight:800;font-size:14px;">
                <span>صافي الراتب المحول:</span>
                <span>${Number(item.net_salary).toLocaleString()} ر.س</span>
              </div>
            </div>
            <button type="button" class="btn btn-green" style="width:100%;" onclick="window.print()">طباعة قسيمة الراتب</button>`
        });
      });

      // ----------------------------------------------------------------------
      // H. Saudi Labor Law End-of-Service Benefits (EOSB) Calculator
      // ----------------------------------------------------------------------
      document.getElementById('eosb-emp-select')?.addEventListener('change', (e) => {
        const emp = state.employees.find(x => String(x.id) === e.target.value);
        if (!emp) return;
        document.getElementById('eosb-salary').value = String(calcEmpGross(emp));
        document.getElementById('eosb-start').value = emp.hire_date;
        calculateEOSB();
      });

      function calculateEOSB() {
        const reason = document.getElementById('eosb-reason').value;
        const salary = Math.max(0, Number(document.getElementById('eosb-salary').value || 0));
        const start = new Date(document.getElementById('eosb-start').value);
        const end = new Date(document.getElementById('eosb-end').value);

        if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
          return showToast('يرجى إدخال تواريخ خدمة صحيحة');
        }

        const diffDays = Math.floor((end - start) / 86400000) + 1;
        const totalYears = diffDays / 365.25;
        const yearsInt = Math.floor(totalYears);
        const monthsInt = Math.floor((totalYears - yearsInt) * 12);

        const first5Years = Math.min(totalYears, 5);
        const after5Years = Math.max(0, totalYears - 5);

        const first5Amount = first5Years * (salary * 0.5);
        const after5Amount = after5Years * salary;
        const fullReward = first5Amount + after5Amount;

        let ratio = 1;
        if (reason === 'article80') {
          ratio = 0;
        } else if (reason === 'resignation') {
          if (totalYears < 2) ratio = 0;
          else if (totalYears < 5) ratio = 1 / 3;
          else if (totalYears < 10) ratio = 2 / 3;
          else ratio = 1;
        }

        const finalReward = fullReward * ratio;

        document.getElementById('eosb-years-badge').textContent = `${totalYears.toFixed(2)} سنة`;
        document.getElementById('eosb-res-duration').textContent = `${yearsInt} سنة و ${monthsInt} شهر (${diffDays} يوم)`;
        document.getElementById('eosb-res-first5').textContent = `${first5Amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س`;
        document.getElementById('eosb-res-after5').textContent = `${after5Amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س`;
        document.getElementById('eosb-res-ratio').textContent = `${Math.round(ratio * 100)}%`;
        document.getElementById('eosb-res-total').textContent = `${finalReward.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س`;
      }

      document.getElementById('btn-calc-eosb')?.addEventListener('click', calculateEOSB);

      // ----------------------------------------------------------------------
      // I. Settings, DB Wipe, Sync & Logout Controls
      // ----------------------------------------------------------------------
      document.getElementById('btn-save-settings')?.addEventListener('click', () => {
        markSynced('تم حفظ إعدادات المنشأة بنجاح');
      });

      document.getElementById('btn-wipe-db')?.addEventListener('click', async () => {
        try {
          const res = await PrimeAPI.json('/api/admin/wipe-hr', { method: 'POST' });
          state.employees = [];
          state.documents = [];
          state.attendance = [];
          state.leaves = [];
          state.loans = [];
          state.runs = [];
          state.payrollItems = {};
          state.selectedEmployeeId = null;
          state.selectedRunId = null;
          await renderAll();
          markSynced(res.message || 'تم مسح جميع بيانات قاعدة البيانات بنجاح');
        } catch (err) {
          showToast(err.message);
        }
      });

      const refreshAll = async () => {
        try {
          await window.bootstrapHR(true);
        } catch (err) {
          showToast(err.message);
        }
      };
      document.getElementById('btn-sb-refresh')?.addEventListener('click', refreshAll);
      document.getElementById('btn-mobile-refresh')?.addEventListener('click', refreshAll);
      document.getElementById('btn-dash-refresh')?.addEventListener('click', refreshAll);

      document.getElementById('btn-sb-exit')?.addEventListener('click', () => {
        closeDrawer();
        openModal({
          title: 'تأكيد تسجيل الخروج',
          bodyHtml: '<p style="font-weight:600;">هل ترغب في تسجيل الخروج من نظام الموارد البشرية – برايم؟</p>',
          confirmText: 'تسجيل الخروج',
          confirmClass: 'btn btn-danger',
          onConfirm: () => {
            PrimeAPI.clearSession();
            location.reload();
          }
        });
      });

      document.getElementById('btn-whatsapp')?.addEventListener('click', () => {
        closeDrawer();
        showToast('التواصل المباشر مع الدعم الفني عبر واتساب: 966500000000+');
      });

      document.getElementById('btn-support')?.addEventListener('click', () => {
        closeDrawer();
        const u = PrimeAPI.getUser();
        showToast(u ? `المستخدم الحالي: ${u.full_name} (${u.role_key})` : 'نظام برايم للموارد البشرية');
      });
    })();
  </script>

  <!-- ========================================================================
       8. AUTHENTICATION, RBAC ENFORCEMENT & BOOTSTRAP TRIGGER
       ======================================================================== -->
  <script>
    function applyRBAC() {
      document.querySelectorAll('[data-module]').forEach((el) => {
        const mod = el.getAttribute('data-module');
        const act = el.getAttribute('data-action') || 'can_view';
        el.style.display = PrimeAPI.can(mod, act) ? '' : 'none';
      });
      const user = PrimeAPI.getUser();
      const badge = document.getElementById('currentUserName');
      if (badge && user) badge.textContent = `${user.full_name} (${user.role_key})`;
    }

    window.addEventListener('prime:unauthorized', () => {
      document.getElementById('loginOverlay').style.display = 'flex';
    });

    async function initApp() {
      const overlay = document.getElementById('loginOverlay');
      if (!PrimeAPI.getToken()) {
        overlay.style.display = 'flex';
        return;
      }
      try {
        overlay.style.display = 'none';
        applyRBAC();
        await window.bootstrapHR(false);
      } catch {
        PrimeAPI.clearSession();
        overlay.style.display = 'flex';
      }
    }

    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('loginError');
      const btn = document.getElementById('btn-login-submit');
      errBox.style.display = 'none';
      btn.disabled = true;
      btn.textContent = 'جاري التحقق...';

      try {
        await PrimeAPI.login(
          document.getElementById('loginUser').value.trim(),
          document.getElementById('loginPass').value
        );
        document.getElementById('loginOverlay').style.display = 'none';
        applyRBAC();
        await window.bootstrapHR(false);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.style.display = 'block';
      } finally {
        btn.disabled = false;
        btn.textContent = 'تسجيل الدخول';
      }
    });

    initApp();
  </script>
</body>
</html>
