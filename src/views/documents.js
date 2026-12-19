import { state, can } from '../state.js?v=14';
import { t, bi } from '../i18n.js?v=14';
import { api } from '../api.js?v=14';
import { esc } from '../escape.js?v=14';
import { daysUntil } from './dashboard.js?v=14';
import { renderTable, badge } from '../components/table.js?v=14';
import { openModal, closeModal, showToast } from '../components/modal.js?v=14';

let docFilter = 'all';

export function renderDocuments() {
  if (!can('hr_docs', 'can_view')) {
    return `<div class="bg-surface border border-hairline rounded-lg p-8 text-center text-sm text-ink-muted">${t('common.no_permission')}</div>`;
  }

  const { documents, employees } = state.data;
  const empMap = new Map(employees.map((e) => [e.id, e]));

  const enriched = documents.map((d) => ({ ...d, days: daysUntil(d.expiry_date) }));
  const filtered = enriched.filter((d) => {
    if (docFilter === 'expiring') return d.days <= 60;
    if (docFilter === 'expired') return d.days < 0;
    return true;
  });

  const tableHtml = renderTable({
    columns: [
      {
        label: t('emp.name'),
        render: (d) => {
          const emp = empMap.get(d.employee_id);
          return emp ? `<span class="font-medium">${bi(emp.full_name_ar, emp.full_name_en)}</span>` : '-';
        },
      },
      { label: t('doc.type'), render: (d) => t('doc.' + d.doc_type) },
      { label: t('doc.number'), render: (d) => `<span class="ltr-num">${esc(d.doc_number)}</span>` },
      { label: t('doc.expiry'), render: (d) => `<span class="ltr-num">${esc(d.expiry_date)}</span>` },
      {
        label: t('doc.remaining'),
        render: (d) => {
          if (d.days < 0) return badge(t('doc.expired'), 'danger');
          if (d.days <= 60) return badge(`${d.days} ${t('common.days')}`, 'warning');
          return badge(t('doc.valid'), 'success');
        },
      },
      {
        label: t('doc.r2_file'),
        render: (d) => `<span class="text-xs text-ink-muted ltr-num">${esc(d.r2_file_key)}</span>`,
      },
    ],
    rows: filtered,
  });

  return `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="inline-flex rounded-md border border-hairline bg-surface p-0.5 text-xs font-medium">
          ${[
            ['all', 'common.all'],
            ['expiring', 'doc.expiring_soon'],
            ['expired', 'doc.expired'],
          ]
            .map(
              ([id, key]) => `
              <button type="button" data-doc-filter="${id}" class="px-3 py-1.5 rounded-xs cursor-pointer ${
                docFilter === id ? 'bg-ledger text-white font-semibold' : 'text-ink-muted hover:text-ink'
              }">${t(key)}</button>`
            )
            .join('')}
        </div>

        ${
          can('hr_docs', 'can_create')
            ? `<button id="add-doc-btn" type="button" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('doc.add')}</button>`
            : ''
        }
      </div>

      ${tableHtml}
    </div>
  `;
}

export function bindDocumentsEvents(rerender) {
  document.querySelectorAll('[data-doc-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      docFilter = btn.dataset.docFilter;
      rerender();
    });
  });

  const addBtn = document.getElementById('add-doc-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      const empOpts = state.data.employees
        .map((e) => `<option value="${Number(e.id)}">${esc(e.emp_code)} — ${bi(e.full_name_ar, e.full_name_en)}</option>`)
        .join('');

      openModal({
        title: t('doc.add'),
        bodyHtml: `
          <form id="add-doc-form" class="space-y-3.5 text-sm">
            <div>
              <label class="block text-xs font-medium mb-1">${t('emp.name')}</label>
              <select name="employee_id" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">${empOpts}</select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('doc.type')}</label>
              <select name="doc_type" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">
                <option value="iqama">${t('doc.iqama')}</option>
                <option value="national_id">${t('doc.national_id')}</option>
                <option value="passport">${t('doc.passport')}</option>
                <option value="medical_insurance">${t('doc.medical_insurance')}</option>
                <option value="work_permit">${t('doc.work_permit')}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('doc.number')}</label>
              <input name="doc_number" required placeholder="2451987621" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-medium mb-1">${t('doc.issue')}</label>
                <input name="issue_date" type="date" value="2026-12-16" required class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
              </div>
              <div>
                <label class="block text-xs font-medium mb-1">${t('doc.expiry')}</label>
                <input name="expiry_date" type="date" value="2027-01-30" required class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
              </div>
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" data-modal-close class="px-4 py-2 text-sm border border-hairline rounded-md hover:bg-canvas cursor-pointer">${t('common.cancel')}</button>
          <button type="submit" form="add-doc-form" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('common.save')}</button>
        `,
        onMount(backdrop) {
          backdrop.querySelector('#add-doc-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
              await api.createDocument(Object.fromEntries(new FormData(e.target).entries()));
              closeModal();
              showToast(t('doc.added'));
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        },
      });
    });
  }
}
