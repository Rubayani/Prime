import { state, can } from '../state.js?v=12';
import { t, bi, formatSAR, formatNumber } from '../i18n.js?v=12';
import { esc } from '../escape.js?v=12';
import { badge, statusBadge } from '../components/table.js?v=12';

function getRiyadhDate(offsetDays = 0) {
  return new Date(Date.now() + 3 * 3600 * 1000 + offsetDays * 86400 * 1000).toISOString().slice(0, 10);
}

export function daysUntil(dateStr) {
  const nowRiyadh = getRiyadhDate(0);
  const today = new Date(nowRiyadh + 'T00:00:00Z');
  const target = new Date(dateStr + 'T00:00:00Z');
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}

function renderTrendSvg(attendance, activeCount) {
  const days = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const iso = getRiyadhDate(offset);
    const logs = (attendance || []).filter((a) => a.work_date === iso && a.employee_id);
    const seen = new Map();
    for (const l of logs) {
      if (!seen.has(l.employee_id)) seen.set(l.employee_id, l);
    }
    let present = 0;
    let late = 0;
    for (const l of seen.values()) {
      if (l.status === 'present' || l.status === 'late') present += 1;
      if (l.status === 'late') late += 1;
    }
    days.push({ label: iso.slice(5), present, late });
  }

  const w = 600;
  const h = 185;
  const padL = 38;
  const padR = 40;
  const padT = 18;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxPresent = Math.max(20, Math.ceil((activeCount || 20) / 20) * 20);
  const maxLate = Math.max(10, Math.ceil((Math.max(...days.map((d) => d.late), 4) + 2) / 5) * 5);

  const xAt = (i) => padL + (i / (days.length - 1)) * plotW;
  const yPresent = (v) => padT + plotH - (v / maxPresent) * plotH;
  const yLate = (v) => padT + plotH - (v / maxLate) * plotH;

  const presentPts = days.map((d, i) => `${xAt(i).toFixed(1)},${yPresent(d.present).toFixed(1)}`).join(' ');
  const latePts = days.map((d, i) => `${xAt(i).toFixed(1)},${yLate(d.late).toFixed(1)}`).join(' ');

  const leftTicks = [0, Math.round(maxPresent / 3), Math.round((maxPresent * 2) / 3), maxPresent];
  const leftGrid = leftTicks
    .map(
      (v) => `
      <line x1="${padL}" y1="${yPresent(v).toFixed(1)}" x2="${w - padR}" y2="${yPresent(v).toFixed(1)}" stroke="var(--border-hairline)" stroke-width="1" />
      <text x="${padL - 8}" y="${(yPresent(v) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--ink-secondary)" font-family="IBM Plex Mono, monospace">${v}</text>`
    )
    .join('');

  const rightTicks = [0, Math.round(maxLate / 2), maxLate]
    .map(
      (v) => `
      <text x="${w - padR + 8}" y="${(yLate(v) + 4).toFixed(1)}" text-anchor="start" font-size="11" fill="var(--brand-accent-ink)" font-family="IBM Plex Mono, monospace">${v}</text>`
    )
    .join('');

  const xLabels = days
    .map(
      (d, i) => `
      <text x="${xAt(i).toFixed(1)}" y="${h - 7}" text-anchor="middle" font-size="11" fill="var(--ink-secondary)" font-family="IBM Plex Mono, monospace">${esc(d.label)}</text>
      <circle cx="${xAt(i).toFixed(1)}" cy="${yPresent(d.present).toFixed(1)}" r="3.5" fill="var(--brand-primary)">
        <title>${esc(d.label)}: ${d.present} ${esc(t('att.present'))}, ${d.late} ${esc(t('att.late_status'))}</title>
      </circle>
      <circle cx="${xAt(i).toFixed(1)}" cy="${yLate(d.late).toFixed(1)}" r="3" fill="var(--brand-accent-ink)">
        <title>${esc(d.label)}: ${d.late} ${esc(t('att.late_status'))}</title>
      </circle>`
    )
    .join('');

  return `
    <svg class="trend-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(t('dash.trend_title'))}">
      ${leftGrid}
      ${rightTicks}
      <polyline fill="none" stroke="var(--brand-primary)" stroke-width="2.2" points="${presentPts}" />
      <polyline fill="none" stroke="var(--brand-accent-ink)" stroke-width="1.8" stroke-dasharray="5 3" points="${latePts}" />
      ${xLabels}
    </svg>
    <div class="chart-legend">
      <span class="legend-item"><span class="legend-line"></span>${esc(t('att.present'))} (0–${maxPresent})</span>
      <span class="legend-item"><span class="legend-line dashed"></span>${esc(t('att.late_status'))} (0–${maxLate})</span>
    </div>
  `;
}

function renderBullet(label, stat, valuePct, targetPct, warn = false) {
  const clamped = Math.max(0, Math.min(100, valuePct));
  return `
    <div class="bullet-row">
      <div class="bullet-meta">
        <span class="bullet-name">${label}</span>
        <span class="bullet-stat ltr-num">${esc(stat)}</span>
      </div>
      <div class="bullet-track" role="meter" aria-valuenow="${clamped}" aria-valuemin="0" aria-valuemax="100">
        <div class="bullet-range-ok" style="width:${targetPct}%"></div>
        <div class="bullet-bar ${warn ? 'warn' : ''}" style="width:${clamped}%"></div>
        <div class="bullet-target" style="left:${targetPct}%"></div>
      </div>
    </div>
  `;
}

export function renderDashboard() {
  const { employees, documents, leaves, payroll_runs, attendance, shifts } = state.data;
  const activeEmps = employees.filter((e) => e.status === 'active');
  const saudiCount = activeEmps.filter((e) => e.nationality === 'Saudi').length;
  const nonSaudiCount = activeEmps.length - saudiCount;
  const saudizationPct = activeEmps.length ? Math.round((saudiCount / activeEmps.length) * 100) : 0;

  const today = getRiyadhDate(0);
  const todayLogs = (attendance || []).filter((a) => a.work_date === today && a.employee_id);
  const seenToday = new Map();
  for (const log of todayLogs) {
    if (!seenToday.has(log.employee_id)) seenToday.set(log.employee_id, log);
  }
  const onLeaveToday = new Set(
    (leaves || [])
      .filter((l) => l.status === 'approved' && l.start_date <= today && l.end_date >= today)
      .map((l) => l.employee_id)
  );
  let checkedInCount = 0;
  let lateTodayCount = 0;
  for (const emp of activeEmps) {
    const log = seenToday.get(emp.id);
    if (log && (log.status === 'present' || log.status === 'late')) {
      checkedInCount += 1;
      if (log.status === 'late') lateTodayCount += 1;
    }
  }
  const absentTodayCount = Math.max(0, activeEmps.length - checkedInCount - onLeaveToday.size);

  const docAlerts = documents
    .map((d) => ({ ...d, days: daysUntil(d.expiry_date) }))
    .filter((d) => d.days <= 60)
    .sort((a, b) => a.days - b.days);

  const pendingLeaves = leaves.filter((l) => l.status === 'pending');
  const currentRun = payroll_runs.find((r) => r.period_month === state.selectedPayrollMonth) || payroll_runs[0];
  const empMap = new Map(employees.map((e) => [e.id, e]));
  const canPayroll = can('hr_payroll', 'can_view') && currentRun;

  // Live top-3 shift coverage bullets + Nitaqat bullet
  const shiftBullets = (shifts || [])
    .map((sh) => {
      const assigned = activeEmps.filter((e) => e.shift_id === sh.id);
      const presentInShift = assigned.filter((e) => {
        const log = seenToday.get(e.id);
        return log && (log.status === 'present' || log.status === 'late');
      }).length;
      return { sh, assigned: assigned.length, present: presentInShift };
    })
    .filter((x) => x.assigned > 0)
    .sort((a, b) => b.assigned - a.assigned)
    .slice(0, 3)
    .map((x) => {
      const pct = Math.round((x.present / x.assigned) * 100);
      return renderBullet(bi(x.sh.name_ar, x.sh.name_en), `${x.present} / ${x.assigned} (${pct}%)`, pct, 85, pct < 85);
    })
    .join('');

  return `
    <div class="space-y-4">
      <section class="metric-band" aria-label="${esc(t('nav.dashboard'))}">
        <div class="metric-cell">
          <div class="metric-label">
            <span>${esc(t('dash.total_employees'))}</span>
            ${badge(t('dash.nitaqat_band'), 'success')}
          </div>
          <div class="metric-value num">${formatNumber(activeEmps.length)}</div>
          <div class="metric-foot">${saudiCount} ${esc(t('common.saudi'))} · ${nonSaudiCount} ${esc(t('common.non_saudi'))} (<span class="ltr-num">${saudizationPct}%</span>)</div>
        </div>

        <div class="metric-cell">
          <div class="metric-label">
            <span>${esc(t('dash.checked_in'))}</span>
            <span class="metric-live"><span class="status-led ok" aria-hidden="true"></span>${esc(t('bio.live'))}</span>
          </div>
          <div class="metric-value ok num"><span class="ltr-num">${checkedInCount}<span class="metric-denom">/${activeEmps.length}</span></span></div>
          <div class="metric-foot">${lateTodayCount} ${esc(t('att.late_status'))} · ${absentTodayCount} ${esc(t('att.absent'))} · ${onLeaveToday.size} ${esc(t('att.on_leave'))}</div>
        </div>

        <div class="metric-cell">
          <div class="metric-label">
            <span>${esc(t('dash.expiring_docs'))}</span>
            <a href="#/documents" class="text-xs font-semibold text-ledger hover:underline">${esc(t('dash.view_all'))}</a>
          </div>
          <div class="metric-value ${docAlerts.length ? 'warn' : ''} num">${formatNumber(docAlerts.length)}</div>
          <div class="metric-foot">${docAlerts.filter((d) => d.days < 0).length} ${esc(t('doc.expired'))}</div>
        </div>

        <div class="metric-cell">
          <div class="metric-label">
            <span>${esc(t('dash.monthly_payroll'))}</span>
            ${canPayroll ? statusBadge(currentRun.status) : ''}
          </div>
          <div class="metric-value num">${canPayroll ? formatSAR(currentRun.total_net) : '—'}</div>
          <div class="metric-foot ltr-num">${canPayroll ? esc(currentRun.period_month) : ''}</div>
        </div>
      </section>

      <section class="dash-grid">
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">${esc(t('dash.trend_title'))}</h2>
              <p class="panel-sub">${esc(t('dash.trend_sub'))}</p>
            </div>
            <a href="#/attendance" class="text-xs font-semibold text-ledger hover:underline">${esc(t('dash.view_all'))}</a>
          </div>
          <div class="panel-body">${renderTrendSvg(attendance, activeEmps.length)}</div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2 class="panel-title">${esc(t('dash.coverage_title'))}</h2>
            <span class="panel-sub mono">${esc(t('dash.target_marker'))}</span>
          </div>
          <div class="panel-body bullet-list">
            ${shiftBullets}
            ${renderBullet(esc(t('dash.saudization')), `${saudizationPct}% / 27%`, saudizationPct, 27, saudizationPct < 27)}
          </div>
        </div>
      </section>

      <section class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div class="lg:col-span-7 panel overflow-hidden">
          <div class="panel-head">
            <h2 class="panel-title">${esc(t('dash.alerts_title'))}</h2>
            <a href="#/documents" class="text-xs font-semibold text-ledger hover:underline">${esc(t('dash.view_all'))}</a>
          </div>
          <div class="divide-y divide-hairline">
            ${
              docAlerts.length
                ? docAlerts
                    .slice(0, 8)
                    .map((doc) => {
                      const emp = empMap.get(doc.employee_id);
                      const isExpired = doc.days < 0;
                      return `
                      <div class="px-4 py-3 flex items-center justify-between gap-3">
                        <div class="min-w-0">
                          <div class="text-sm font-medium text-ink truncate">${emp ? bi(emp.full_name_ar, emp.full_name_en) : ''}</div>
                          <div class="text-xs text-ink-muted">${esc(t('doc.' + doc.doc_type))} — <span class="ltr-num">${esc(doc.doc_number)}</span></div>
                        </div>
                        <div class="shrink-0 flex items-center gap-3">
                          <span class="text-xs text-ink-muted ltr-num">${esc(doc.expiry_date)}</span>
                          ${badge(isExpired ? t('doc.expired') : `${doc.days} ${t('common.days')}`, isExpired ? 'danger' : 'warning')}
                        </div>
                      </div>`;
                    })
                    .join('')
                : `<div class="px-4 py-8 text-center text-sm text-ink-muted">${esc(t('common.empty'))}</div>`
            }
          </div>
        </div>

        <div class="lg:col-span-5 space-y-4">
          <div class="panel overflow-hidden">
            <div class="panel-head">
              <h2 class="panel-title">${esc(t('dash.pending_leaves'))}</h2>
              <a href="#/leaves" class="text-xs font-semibold text-ledger hover:underline">${esc(t('dash.view_all'))}</a>
            </div>
            <div class="divide-y divide-hairline">
              ${
                pendingLeaves.length
                  ? pendingLeaves
                      .map((lv) => {
                        const emp = empMap.get(lv.employee_id);
                        return `
                        <div class="px-4 py-3 flex items-center justify-between gap-3">
                          <div class="min-w-0">
                            <div class="text-sm font-medium text-ink truncate">${emp ? bi(emp.full_name_ar, emp.full_name_en) : ''}</div>
                            <div class="text-xs text-ink-muted">${esc(t('leave.' + lv.leave_type))} · <span class="ltr-num">${esc(lv.start_date)}</span> (${Number(lv.total_days)} ${esc(t('common.days'))})</div>
                          </div>
                          ${statusBadge(lv.status)}
                        </div>`;
                      })
                      .join('')
                  : `<div class="px-4 py-8 text-center text-sm text-ink-muted">${esc(t('common.empty'))}</div>`
              }
            </div>
          </div>

          ${
            canPayroll
              ? `
          <div class="panel">
            <div class="panel-head">
              <h2 class="panel-title">${esc(t('dash.payroll_status'))}</h2>
              <a href="#/payroll" class="text-xs font-semibold text-ledger hover:underline">${esc(t('dash.view_all'))}</a>
            </div>
            <div class="panel-body space-y-2 text-sm">
              <div class="flex items-center justify-between">
                <span class="text-ink-muted">${esc(t('pay.gross'))}</span>
                <span class="font-medium tabular">${formatSAR(currentRun.total_gross)}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-ink-muted">${esc(t('pay.deductions'))}</span>
                <span class="font-medium text-red-700 tabular">${formatSAR(currentRun.total_deductions)}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-ink-muted">${esc(t('pay.gosi_employer'))}</span>
                <span class="font-medium tabular">${formatSAR(currentRun.total_employer_gosi)}</span>
              </div>
              <div class="pt-2.5 mt-2.5 border-t border-hairline flex items-center justify-between font-semibold">
                <span>${esc(t('pay.net'))}</span>
                <span class="text-ledger tabular">${formatSAR(currentRun.total_net)}</span>
              </div>
            </div>
          </div>`
              : ''
          }
        </div>
      </section>
    </div>
  `;
}
