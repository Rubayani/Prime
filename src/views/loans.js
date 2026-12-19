import { state, can } from '../state.js?v=14';
import { t, bi, formatSAR, formatNumber } from '../i18n.js?v=14';
import { api } from '../api.js?v=14';
import { esc } from '../escape.js?v=14';
import { renderTable, statusBadge } from '../components/table.js?v=14';
import { openModal, closeModal, showToast } from '../components/modal.js?v=14';

let loanFilter = 'all';

export function renderLoans() {
  if (!can('hr_loans', 'can_view')) {
    return `<div class="panel p-8 text-center text-sm text-ink-muted">${t('common.no_permission')}</div>`;
  }

  const { loans, employees } = state.data;
  const empMap = new Map(employees.map((e) => [e.id, e]));
  const activeLoans = loans.filter((l) => l.status === 'active');
  const completedLoans = loans.filter((l) => l.status === 'completed');
  const totalOutstanding = activeLoans.reduce((s, l) => s + Number(l.remaining_balance || 0), 0);
  const monthlyRecovery = activeLoans.reduce((s, l) => s + Number(l.monthly_deduction || 0), 0);
  const filtered = loans.filter((l) => loanFilter === 'all' || l.status === loanFilter);

  const tableHtml = renderTable({
    columns: [
      {
        label: t('emp.name'),
        render: (l) => {
          const emp = empMap.get(l.employee_id);
          return emp ? `<span class="font-medium">${bi(emp.full_name_ar, emp.full_name_en)}</span>` : '-';
        },
      },
      { label: t('loan.total'), render: (l) => `<span class="font-medium tabular">${formatSAR(l.total_amount)}</span>` },
      { label: t('loan.monthly'), render: (l) => `<span class="tabular">${formatSAR(l.monthly_deduction)}</span>` },
      { label: t('loan.remaining'), render: (l) => `<span class="font-semibold tabular">${formatSAR(l.remaining_balance)}</span>` },
      {
        label: t('loan.progress'),
        render: (l) => {
          const pct = l.total_amount ? Math.round(((l.total_amount - l.remaining_balance) / l.total_amount) * 100) : 100;
          return `
            <div class="w-28">
              <div class="flex justify-between text-[11px] text-ink-muted mb-1"><span class="ltr-num">${pct}%</span></div>
              <div class="h-1.5 bg-canvas border border-hairline overflow-hidden"><div class="h-full bg-ledger" style="width:${pct}%"></div></div>
            </div>
          `;
        },
      },
      { label: t('loan.start_month'), render: (l) => `<span class="ltr-num text-xs">${esc(l.start_month)}</span>` },
      { label: t('emp.status'), render: (l) => statusBadge(l.status) },
    ],
    rows: filtered,
  });

  return `
    <div class="space-y-4">
      <section class="metric-band metric-band--even">
        <div class="metric-cell">
          <div class="metric-label">${esc(t('loan.active_count'))}</div>
          <div class="metric-value num">${formatNumber(activeLoans.length)}</div>
        </div>
        <div class="metric-cell">
          <div class="metric-label">${esc(t('loan.outstanding'))}</div>
          <div class="metric-value warn num">${formatSAR(totalOutstanding)}</div>
        </div>
        <div class="metric-cell">
          <div class="metric-label">${esc(t('loan.monthly_recovery'))}</div>
          <div class="metric-value brand num">${formatSAR(monthlyRecovery)}</div>
        </div>
        <div class="metric-cell">
          <div class="metric-label">${esc(t('loan.completed_count'))}</div>
          <div class="metric-value num">${formatNumber(completedLoans.length)}</div>
        </div>
      </section>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="inline-flex rounded-xs border border-hairline bg-surface p-0.5 text-xs font-medium">
          ${[
            ['all', 'common.all'],
            ['active', 'common.active'],
            ['completed', 'common.completed'],
          ]
            .map(
              ([id, key]) => `
            <button type="button" data-loan-filter="${id}" class="px-3 py-1.5 rounded-xs cursor-pointer transition-colors ${
              loanFilter === id ? 'bg-ledger text-white font-semibold' : 'text-ink-muted hover:text-ink'
            }">${esc(t(key))}</button>`
            )
            .join('')}
        </div>

        ${
          can('hr_loans', 'can_create')
            ? `<button id="add-loan-btn" type="button" class="btn btn-primary">${esc(t('loan.add'))}</button>`
            : ''
        }
      </div>
      ${tableHtml}
    </div>
  `;
}

export function bindLoansEvents(rerender) {
  document.querySelectorAll('[data-loan-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      loanFilter = btn.dataset.loanFilter;
      rerender();
    });
  });

  const btn = document.getElementById('add-loan-btn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const empOpts = state.data.employees
      .filter((e) => e.status === 'active')
      .map((e) => `<option value="${Number(e.id)}">${esc(e.emp_code)} — ${bi(e.full_name_ar, e.full_name_en)}</option>`)
      .join('');

    openModal({
      title: t('loan.add'),
      bodyHtml: `
        <form id="loan-form" class="space-y-3.5 text-sm">
          <div>
            <label class="block text-xs font-medium mb-1">${t('emp.name')}</label>
            <select name="employee_id" class="w-full px-3 py-2 border border-hairline rounded-xs bg-surface">${empOpts}</select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium mb-1">${t('loan.total')}</label>
              <input name="total_amount" type="number" value="5000" min="100" required class="w-full px-3 py-2 border border-hairline rounded-xs ltr-num" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('loan.monthly')}</label>
              <input name="monthly_deduction" type="number" value="1000" min="100" required class="w-full px-3 py-2 border border-hairline rounded-xs ltr-num" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">${t('loan.start_month')}</label>
            <input name="start_month" type="month" value="2026-12" required class="w-full px-3 py-2 border border-hairline rounded-xs ltr-num" />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" data-modal-close class="btn btn-quiet">${t('common.cancel')}</button>
        <button type="submit" form="loan-form" class="btn btn-primary">${t('common.save')}</button>
      `,
      onMount(backdrop) {
        backdrop.querySelector('#loan-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await api.createLoan(Object.fromEntries(new FormData(e.target).entries()));
            closeModal();
            showToast(t('loan.created'));
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      },
    });
  });
}
