import { state, can } from '../state.js?v=14';
import { t, bi, formatSAR } from '../i18n.js?v=14';
import { api } from '../api.js?v=14';
import { esc } from '../escape.js?v=14';
import { renderTable, statusBadge } from '../components/table.js?v=14';
import { openModal, showToast } from '../components/modal.js?v=14';

export function renderPayroll() {
  if (!can('hr_payroll', 'can_view')) {
    return `<div class="panel p-8 text-center text-sm text-ink-muted">${t('common.no_permission')}</div>`;
  }

  const runs = state.data.payroll_runs || [];
  if (runs.length === 0) {
    return `<div class="panel p-8 text-center text-sm text-ink-muted">${t('common.empty')}</div>`;
  }
  const run = runs.find((r) => r.period_month === state.selectedPayrollMonth) || runs[0];

  const stages = ['draft', 'approved', 'paid'];
  const stageIdx = stages.indexOf(run.status);

  const stepperHtml = `
    <div class="stepper" role="list">
      ${[
        ['draft', 'pay.stage_draft'],
        ['approved', 'pay.stage_approved'],
        ['paid', 'pay.stage_paid'],
      ]
        .map(([st, key], i) => {
          const cls = run.status === 'paid' ? 'done' : i < stageIdx ? 'done' : i === stageIdx ? 'current' : '';
          return `<div class="step ${cls}" role="listitem">${esc(t(key))}</div>`;
        })
        .join('')}
    </div>
  `;

  const tableHtml = renderTable({
    columns: [
      { label: t('emp.code'), render: (i) => `<span class="ltr-num font-medium">${esc(i.emp_code)}</span>` },
      { label: t('emp.name'), render: (i) => `<span class="font-medium">${bi(i.full_name_ar, i.full_name_en)}</span>` },
      { label: t('emp.basic'), render: (i) => formatSAR(i.basic_salary) },
      { label: t('att.ot_pay'), render: (i) => (i.overtime_amount > 0 ? `<span class="text-ledger font-medium">${formatSAR(i.overtime_amount)}</span>` : '<span class="text-ink-muted">—</span>') },
      { label: t('emp.gosi_emp'), render: (i) => (i.gosi_employee_deduction > 0 ? `<span class="text-red-700">${formatSAR(i.gosi_employee_deduction)}</span>` : '<span class="text-ink-muted">0</span>') },
      {
        label: t('pay.deductions'),
        render: (i) => {
          const otherDed = i.unpaid_leave_deduction + i.loan_deduction;
          return otherDed > 0 ? `<span class="text-red-700">${formatSAR(otherDed)}</span>` : '<span class="text-ink-muted">0</span>';
        },
      },
      { label: t('pay.net'), render: (i) => `<span class="font-bold text-ledger">${formatSAR(i.net_salary)}</span>` },
      { label: t('emp.status'), render: (i) => statusBadge(i.payment_status) },
    ],
    rows: run.items,
  });

  return `
    <div class="space-y-4">
      <div class="panel px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <label class="text-xs font-medium text-ink-muted">${esc(t('pay.month'))}:</label>
          <select id="payroll-month-select" class="px-3 py-1.5 text-sm font-medium bg-surface border border-hairline rounded-xs ltr-num cursor-pointer">
            ${runs
              .map((r) => `<option value="${esc(r.period_month)}" ${r.period_month === run.period_month ? 'selected' : ''}>${esc(r.period_month)}</option>`)
              .join('')}
          </select>
          ${statusBadge(run.status)}
        </div>

        <div class="flex flex-wrap items-center gap-2">
          ${
            run.status === 'draft' && can('hr_payroll', 'can_approve')
              ? `<button id="approve-payroll-btn" type="button" class="btn btn-primary">${esc(t('pay.approve_run'))}</button>`
              : ''
          }
          ${
            run.status === 'approved' && can('hr_payroll', 'can_approve')
              ? `<button id="pay-payroll-btn" type="button" class="btn btn-primary">${esc(t('pay.mark_paid'))}</button>`
              : ''
          }
          ${
            can('hr_payroll', 'can_export')
              ? `<button id="wps-preview-btn" type="button" class="btn btn-quiet">${esc(t('pay.wps_preview'))}</button>`
              : ''
          }
        </div>
      </div>

      ${stepperHtml}

      <section class="metric-band metric-band--even">
        <div class="metric-cell">
          <div class="metric-label">${esc(t('pay.gross'))}</div>
          <div class="metric-value num">${formatSAR(run.total_gross)}</div>
        </div>
        <div class="metric-cell">
          <div class="metric-label">${esc(t('pay.deductions'))}</div>
          <div class="metric-value danger num">${formatSAR(run.total_deductions)}</div>
        </div>
        <div class="metric-cell">
          <div class="metric-label">${esc(t('pay.gosi_employer'))}</div>
          <div class="metric-value num">${formatSAR(run.total_employer_gosi)}</div>
        </div>
        <div class="metric-cell">
          <div class="metric-label">${esc(t('pay.net'))}</div>
          <div class="metric-value brand num">${formatSAR(run.total_net)}</div>
        </div>
      </section>

      ${tableHtml}
    </div>
  `;
}

export function bindPayrollEvents(rerender) {
  const monthSel = document.getElementById('payroll-month-select');
  if (monthSel) {
    monthSel.addEventListener('change', (e) => {
      state.selectedPayrollMonth = e.target.value;
      rerender();
    });
  }

  const approveBtn = document.getElementById('approve-payroll-btn');
  if (approveBtn) {
    approveBtn.addEventListener('click', async () => {
      try {
        await api.approvePayroll(state.selectedPayrollMonth);
        showToast(t('pay.approved_toast'));
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  const payBtn = document.getElementById('pay-payroll-btn');
  if (payBtn) {
    payBtn.addEventListener('click', async () => {
      try {
        await api.markPayrollPaid(state.selectedPayrollMonth);
        showToast(t('pay.paid_toast'));
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  const wpsBtn = document.getElementById('wps-preview-btn');
  if (wpsBtn) {
    wpsBtn.addEventListener('click', () => {
      let bank = 'ALRAJHI';
      const renderCsv = () => api.buildWpsCsv(state.selectedPayrollMonth, bank);

      openModal({
        title: `${t('pay.wps_preview')} — ${state.selectedPayrollMonth}`,
        size: 'lg',
        bodyHtml: `
          <div class="space-y-3">
            <div class="flex items-center gap-3 text-sm">
              <label class="text-xs font-medium text-ink-muted">${t('pay.bank')}:</label>
              <select id="wps-bank-sel" class="px-3 py-1.5 text-xs bg-surface border border-hairline rounded-xs">
                <option value="ALRAJHI">Al Rajhi Bank (الراجحي)</option>
                <option value="SNB">Saudi National Bank (الأهلي SNB)</option>
              </select>
            </div>
            <pre id="wps-csv-pre" dir="ltr" class="p-3.5 rounded-xs bg-pine-950 text-emerald-100 text-xs overflow-x-auto leading-relaxed mono">${esc(renderCsv().replace(/^\uFEFF/, ''))}</pre>
          </div>
        `,
        footerHtml: `
          <button type="button" data-modal-close class="btn btn-quiet">${t('common.close')}</button>
          <button type="button" id="download-wps-btn" class="btn btn-primary">${t('pay.wps_download')}</button>
        `,
        onMount(backdrop) {
          const sel = backdrop.querySelector('#wps-bank-sel');
          const pre = backdrop.querySelector('#wps-csv-pre');
          sel.addEventListener('change', (e) => {
            bank = e.target.value;
            pre.textContent = renderCsv().replace(/^\uFEFF/, '');
          });
          backdrop.querySelector('#download-wps-btn').addEventListener('click', () => {
            const blob = new Blob([renderCsv()], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `WPS-${state.selectedPayrollMonth}-${bank}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          });
        },
      });
    });
  }
}
