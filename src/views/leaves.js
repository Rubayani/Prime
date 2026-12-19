import { state, can } from '../state.js?v=13';
import { t, bi } from '../i18n.js?v=13';
import { api } from '../api.js?v=13';
import { esc } from '../escape.js?v=13';
import { renderTable, statusBadge, badge } from '../components/table.js?v=13';
import { openModal, closeModal, showToast } from '../components/modal.js?v=13';

export function renderLeaves() {
  if (!can('hr_leaves', 'can_view')) {
    return `<div class="bg-surface border border-hairline rounded-lg p-8 text-center text-sm text-ink-muted">${t('common.no_permission')}</div>`;
  }

  const { leaves, employees } = state.data;
  const empMap = new Map(employees.map((e) => [e.id, e]));
  const canApprove = can('hr_leaves', 'can_approve');

  const tableHtml = renderTable({
    columns: [
      {
        label: t('emp.name'),
        render: (l) => {
          const emp = empMap.get(l.employee_id);
          return emp ? `<span class="font-medium">${bi(emp.full_name_ar, emp.full_name_en)}</span>` : '-';
        },
      },
      {
        label: t('leave.type'),
        render: (l) => badge(t('leave.' + l.leave_type), l.leave_type === 'unpaid' ? 'warning' : 'neutral'),
      },
      { label: t('leave.period'), render: (l) => `<span class="ltr-num text-xs">${esc(l.start_date)} → ${esc(l.end_date)}</span>` },
      { label: t('leave.days'), render: (l) => `<span class="ltr-num font-medium">${Number(l.total_days)}</span>` },
      { label: t('leave.reason'), render: (l) => `<span class="text-xs text-ink-muted">${bi(l.reason_ar, l.reason_en)}</span>` },
      { label: t('emp.status'), render: (l) => statusBadge(l.status) },
      {
        label: '',
        render: (l) => {
          if (l.status !== 'pending' || !canApprove) return '';
          return `
            <div class="flex items-center gap-1.5">
              <button type="button" data-leave-approve="${Number(l.id)}" class="px-2.5 py-1 text-xs font-medium text-white bg-ledger hover:bg-ledger-hover rounded cursor-pointer">${t('leave.approve')}</button>
              <button type="button" data-leave-reject="${Number(l.id)}" class="px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded cursor-pointer">${t('leave.reject')}</button>
            </div>
          `;
        },
      },
    ],
    rows: leaves,
  });

  return `
    <div class="space-y-4">
      <div class="flex items-center justify-end">
        ${
          can('hr_leaves', 'can_create')
            ? `<button id="add-leave-btn" type="button" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('leave.add')}</button>`
            : ''
        }
      </div>
      ${tableHtml}
    </div>
  `;
}

export function bindLeavesEvents() {
  document.querySelectorAll('[data-leave-approve]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api.decideLeave(Number(btn.dataset.leaveApprove), 'approved');
        showToast(t('leave.approved_msg'));
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  document.querySelectorAll('[data-leave-reject]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api.decideLeave(Number(btn.dataset.leaveReject), 'rejected');
        showToast(t('leave.rejected_msg'), 'warning');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  const addBtn = document.getElementById('add-leave-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      const empOpts = state.data.employees
        .filter((e) => e.status === 'active')
        .map((e) => `<option value="${Number(e.id)}">${esc(e.emp_code)} — ${bi(e.full_name_ar, e.full_name_en)}</option>`)
        .join('');

      openModal({
        title: t('leave.add'),
        bodyHtml: `
          <form id="leave-form" class="space-y-3.5 text-sm">
            <div>
              <label class="block text-xs font-medium mb-1">${t('emp.name')}</label>
              <select name="employee_id" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">${empOpts}</select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('leave.type')}</label>
              <select name="leave_type" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">
                <option value="annual">${t('leave.annual')}</option>
                <option value="sick">${t('leave.sick')}</option>
                <option value="unpaid">${t('leave.unpaid')}</option>
                <option value="emergency">${t('leave.emergency')}</option>
              </select>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div>
                <label class="block text-xs font-medium mb-1">${t('doc.issue')}</label>
                <input name="start_date" type="date" value="2026-12-20" required class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
              </div>
              <div>
                <label class="block text-xs font-medium mb-1">${t('doc.expiry')}</label>
                <input name="end_date" type="date" value="2026-12-22" required class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
              </div>
              <div>
                <label class="block text-xs font-medium mb-1">${t('leave.days')}</label>
                <input name="total_days" type="number" value="3" min="1" max="365" required class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('leave.reason')}</label>
              <input name="reason" required maxlength="300" class="w-full px-3 py-2 border border-hairline rounded-md" />
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" data-modal-close class="px-4 py-2 text-sm border border-hairline rounded-md hover:bg-canvas cursor-pointer">${t('common.cancel')}</button>
          <button type="submit" form="leave-form" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('common.save')}</button>
        `,
        onMount(backdrop) {
          backdrop.querySelector('#leave-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
              await api.createLeave(Object.fromEntries(new FormData(e.target).entries()));
              closeModal();
              showToast(t('leave.created_msg'));
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        },
      });
    });
  }
}
