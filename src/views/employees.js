import { state, can } from '../state.js?v=14';
import { t, bi, formatSAR, formatTime12 } from '../i18n.js?v=14';
import { api } from '../api.js?v=14';
import { esc, debounce } from '../escape.js?v=14';
import { calculateGOSI, calculateShiftDurationHours } from '../helpers.js?v=14';
import { renderTable, statusBadge, badge } from '../components/table.js?v=14';
import { openModal, closeModal, showToast } from '../components/modal.js?v=14';

let searchQuery = '';
let statusFilter = 'all';
let shiftFilter = 'all';

function formatShiftOption(s) {
  const hrs = calculateShiftDurationHours(s.start_time, s.end_time);
  return `${bi(s.name_ar, s.name_en)} (${esc(formatTime12(s.start_time))}–${esc(formatTime12(s.end_time))} · ${hrs}h)`;
}

function openEditEmployeeModal(emp) {
  const c = emp.contract;
  const deptOptions = state.data.departments
    .map((d) => `<option value="${Number(d.id)}" ${d.id === emp.department_id ? 'selected' : ''}>${bi(d.name_ar, d.name_en)}</option>`)
    .join('');
  const shiftOptions = state.data.shifts
    .map((s) => `<option value="${Number(s.id)}" ${s.id === emp.shift_id ? 'selected' : ''}>${formatShiftOption(s)}</option>`)
    .join('');

  openModal({
    title: `${t('emp.edit')} — ${emp.emp_code}`,
    size: 'lg',
    bodyHtml: `
      <form id="edit-emp-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
        <div>
          <label class="block text-xs font-medium mb-1">الاسم الكامل (عربي)</label>
          <input name="full_name_ar" required value="${esc(emp.full_name_ar)}" class="w-full px-3 py-2 border border-hairline rounded-md" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">Full Name (English)</label>
          <input name="full_name_en" required value="${esc(emp.full_name_en)}" class="w-full px-3 py-2 border border-hairline rounded-md" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.id_number')}</label>
          <input name="id_number" value="${emp.id_missing ? '' : esc(emp.id_number)}" placeholder="1098765432" maxlength="10" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.nationality')}</label>
          <input name="nationality" value="${esc(emp.nationality)}" placeholder="Saudi / Egyptian / Yemeni" class="w-full px-3 py-2 border border-hairline rounded-md" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.department')}</label>
          <select name="department_id" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">${deptOptions}</select>
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('shift.label')}</label>
          <select name="shift_id" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">${shiftOptions}</select>
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.job_title')}</label>
          <input name="job_title_ar" required value="${esc(emp.job_title_ar)}" class="w-full px-3 py-2 border border-hairline rounded-md" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('shift.iqama_prof')}</label>
          <input name="iqama_profession" value="${esc(emp.iqama_profession || '')}" class="w-full px-3 py-2 border border-hairline rounded-md" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('shift.mobile')}</label>
          <input name="mobile" value="${esc(emp.mobile || '')}" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('att.biotime_code')}</label>
          <input name="biotime_code" value="${esc(emp.biotime_code || '')}" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.hire_date')}</label>
          <input name="hire_date" type="date" value="${esc(emp.hire_date)}" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.status')}</label>
          <select name="status" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">
            <option value="active" ${emp.status === 'active' ? 'selected' : ''}>${t('common.active')}</option>
            <option value="inactive" ${emp.status === 'inactive' ? 'selected' : ''}>${t('common.inactive')}</option>
            <option value="terminated" ${emp.status === 'terminated' ? 'selected' : ''}>${t('common.terminated')}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.contract_type')}</label>
          <select name="contract_type" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">
            <option value="fixed" ${c.contract_type === 'fixed' ? 'selected' : ''}>${t('emp.fixed')}</option>
            <option value="unlimited" ${c.contract_type === 'unlimited' ? 'selected' : ''}>${t('emp.unlimited')}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.qiwa_no')}</label>
          <input name="qiwa_contract_no" value="${esc(c.qiwa_contract_no || '')}" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
        </div>
        <div class="sm:col-span-2">
          <label class="block text-xs font-medium mb-1">${t('emp.iban')}</label>
          <input name="iban" value="${esc(emp.iban)}" maxlength="24" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.basic')}</label>
          <input name="basic_salary" type="number" required value="${Number(c.basic_salary)}" min="0" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.housing')}</label>
          <input name="housing_allowance" type="number" value="${Number(c.housing_allowance)}" min="0" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.transport')}</label>
          <input name="transport_allowance" type="number" value="${Number(c.transport_allowance)}" min="0" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('emp.other')}</label>
          <input name="other_allowances" type="number" value="${Number(c.other_allowances)}" min="0" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
        </div>
        <div id="edit-emp-err" class="sm:col-span-2 text-xs text-red-700 hidden"></div>
      </form>
    `,
    footerHtml: `
      <button type="button" data-modal-close class="px-4 py-2 text-sm border border-hairline rounded-md hover:bg-canvas cursor-pointer">${t('common.cancel')}</button>
      <button type="submit" form="edit-emp-form" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('common.save')}</button>
    `,
    onMount(backdrop) {
      const form = backdrop.querySelector('#edit-emp-form');
      const errEl = backdrop.querySelector('#edit-emp-err');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(form).entries());
        if (fd.id_number.trim() && !/^[12]\d{9}$/.test(fd.id_number.trim())) {
          errEl.textContent = t('emp.id_err');
          errEl.classList.remove('hidden');
          return;
        }
        if (fd.iban.trim() && !/^SA[A-Za-z0-9]{22}$/i.test(fd.iban.trim())) {
          errEl.textContent = t('emp.iban_err');
          errEl.classList.remove('hidden');
          return;
        }
        try {
          await api.updateEmployee(emp.id, fd);
          closeModal();
          showToast(t('emp.updated'));
        } catch (err) {
          errEl.textContent = err.message;
          errEl.classList.remove('hidden');
        }
      });
    },
  });
}

export function renderEmployees() {
  if (!can('hr_employees', 'can_view')) {
    return `<div class="bg-surface border border-hairline rounded-lg p-8 text-center text-sm text-ink-muted">${t('common.no_permission')}</div>`;
  }

  const { employees, departments, shifts } = state.data;
  const deptMap = new Map(departments.map((d) => [d.id, d]));
  const shiftMap = new Map(shifts.map((s) => [s.id, s]));

  const filtered = employees.filter((e) => {
    const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
    const matchesShift = shiftFilter === 'all' || String(e.shift_id) === String(shiftFilter);
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      e.emp_code.toLowerCase().includes(q) ||
      e.full_name_ar.toLowerCase().includes(q) ||
      e.full_name_en.toLowerCase().includes(q) ||
      e.job_title_ar.toLowerCase().includes(q) ||
      String(e.biotime_code || '').toLowerCase().includes(q) ||
      e.id_number.includes(q);
    return matchesStatus && matchesShift && matchesQuery;
  });

  const tableHtml = renderTable({
    columns: [
      { label: t('emp.code'), render: (e) => `<span class="ltr-num font-medium text-pine-900">${esc(e.emp_code)}</span>` },
      {
        label: t('emp.name'),
        render: (e) => `
          <div class="font-medium text-ink">${bi(e.full_name_ar, e.full_name_en)}</div>
          <div class="text-xs text-ink-muted">${bi(e.job_title_ar, e.job_title_en)}</div>
        `,
      },
      { label: t('emp.id_number'), render: (e) => `<span class="ltr-num text-ink-muted">${e.id_missing ? '—' : esc(e.id_number)}</span>` },
      {
        label: t('emp.nationality'),
        render: (e) => badge(e.nationality === 'Saudi' ? t('common.saudi') : bi(e.nationality_ar, e.nationality), e.nationality === 'Saudi' ? 'success' : 'neutral'),
      },
      {
        label: t('shift.label'),
        render: (e) => {
          const sh = shiftMap.get(e.shift_id);
          if (!sh) return `<span class="text-xs text-ink-muted">${t('shift.unassigned')}</span>`;
          return `
            <div class="text-xs font-medium text-ink">${bi(sh.name_ar, sh.name_en)}</div>
            <div class="text-[11px] text-ink-muted ltr-num">${esc(formatTime12(sh.start_time))} – ${esc(formatTime12(sh.end_time))}</div>
          `;
        },
      },
      {
        label: t('emp.department'),
        render: (e) => {
          const d = deptMap.get(e.department_id);
          return d ? `<span class="text-xs">${bi(d.name_ar, d.name_en)}</span>` : '-';
        },
      },
      {
        label: t('emp.salary'),
        render: (e) => {
          const c = e.contract;
          const gross = c.basic_salary + c.housing_allowance + c.transport_allowance + c.other_allowances;
          return gross > 0 ? `<span class="font-medium tabular">${formatSAR(gross)}</span>` : '<span class="text-ink-muted">—</span>';
        },
      },
      { label: t('emp.status'), render: (e) => statusBadge(e.status) },
      {
        label: '',
        render: (e) => `
          <div class="flex items-center gap-2 justify-end">
            <button type="button" data-emp-detail="${Number(e.id)}" class="text-xs font-medium text-ledger hover:underline cursor-pointer">${t('common.view')}</button>
            ${can('hr_employees', 'can_edit') ? `<button type="button" data-emp-edit="${Number(e.id)}" class="text-xs font-medium text-ink-muted hover:text-ink hover:underline cursor-pointer">${t('common.edit')}</button>` : ''}
          </div>
        `,
      },
    ],
    rows: filtered,
  });

  return `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <input id="emp-search" type="search" value="${esc(searchQuery)}" placeholder="${t('common.search')}" class="w-full sm:w-64 px-3 py-2 text-sm bg-surface border border-hairline rounded-xs" />
          <select id="emp-shift-filter" class="px-3 py-2 text-sm bg-surface border border-hairline rounded-xs cursor-pointer">
            <option value="all" ${shiftFilter === 'all' ? 'selected' : ''}>${t('shift.label')}: ${t('common.all')}</option>
            ${shifts.map((s) => `<option value="${Number(s.id)}" ${String(shiftFilter) === String(s.id) ? 'selected' : ''}>${bi(s.name_ar, s.name_en)}</option>`).join('')}
          </select>
          <select id="emp-status-filter" class="px-3 py-2 text-sm bg-surface border border-hairline rounded-xs cursor-pointer">
            <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>${t('common.all')}</option>
            <option value="active" ${statusFilter === 'active' ? 'selected' : ''}>${t('common.active')}</option>
            <option value="inactive" ${statusFilter === 'inactive' ? 'selected' : ''}>${t('common.inactive')}</option>
          </select>
          <span class="text-xs text-ink-muted ltr-num">${filtered.length} / ${employees.length}</span>
        </div>
        ${
          can('hr_employees', 'can_create')
            ? `<button id="add-emp-btn" type="button" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer transition-colors">${t('emp.add')}</button>`
            : ''
        }
      </div>

      ${tableHtml}
    </div>
  `;
}

export function bindEmployeesEvents(rerender) {
  const search = document.getElementById('emp-search');
  if (search) {
    const onSearch = debounce((val) => {
      searchQuery = val;
      rerender();
      const input = document.getElementById('emp-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }, 150);
    search.addEventListener('input', (e) => onSearch(e.target.value));
  }

  const filter = document.getElementById('emp-status-filter');
  if (filter) {
    filter.addEventListener('change', (e) => {
      statusFilter = e.target.value;
      rerender();
    });
  }

  const shFilter = document.getElementById('emp-shift-filter');
  if (shFilter) {
    shFilter.addEventListener('change', (e) => {
      shiftFilter = e.target.value;
      rerender();
    });
  }

  document.querySelectorAll('[data-emp-detail]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const emp = state.data.employees.find((e) => e.id === Number(btn.dataset.empDetail));
      if (!emp) return;
      const c = emp.contract;
      const gosi = calculateGOSI(c.basic_salary, emp.nationality);
      const gross = c.basic_salary + c.housing_allowance + c.transport_allowance + c.other_allowances;
      const canEdit = can('hr_employees', 'can_edit');

      const shiftOptions = state.data.shifts
        .map((s) => `<option value="${Number(s.id)}" ${s.id === emp.shift_id ? 'selected' : ''}>${formatShiftOption(s)}</option>`)
        .join('');

      openModal({
        title: `${state.lang === 'en' ? emp.full_name_en || emp.full_name_ar : emp.full_name_ar} (${emp.emp_code})`,
        size: 'lg',
        bodyHtml: `
          <div class="space-y-4 text-sm">
            <div class="p-4 rounded-md bg-ledger-soft/60 border border-ledger/25 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <label for="emp-shift-select" class="text-xs font-semibold text-pine-900">${t('shift.assign_title')} &amp; ${t('att.biotime_code')}</label>
                ${can('admin_settings', 'can_view') ? `<a href="#/settings" data-modal-close class="text-xs font-medium text-ledger hover:underline">${t('set.shifts')}</a>` : ''}
              </div>
              <div class="flex flex-wrap items-center gap-2.5">
                <select id="emp-shift-select" ${canEdit ? '' : 'disabled'} class="flex-1 min-w-[200px] px-3 py-2 text-sm bg-surface border border-hairline rounded-md focus:outline-none focus:border-ledger ${canEdit ? 'cursor-pointer' : 'opacity-70'}">
                  ${shiftOptions}
                </select>
                <input id="emp-biotime-input" type="text" value="${esc(emp.biotime_code || '')}" placeholder="${t('att.biotime_code')}" ${canEdit ? '' : 'disabled'} class="w-40 px-3 py-2 text-sm bg-surface border border-hairline rounded-md ltr-num focus:outline-none focus:border-ledger ${canEdit ? '' : 'opacity-70'}" />
                ${
                  canEdit
                    ? `<button type="button" id="save-emp-shift-btn" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('shift.save_assignment')}</button>`
                    : ''
                }
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="p-3.5 rounded-md bg-canvas border border-hairline space-y-2">
                <div class="font-semibold text-ink mb-2">${t('emp.name')}</div>
                <div class="flex justify-between"><span class="text-ink-muted">${t('emp.id_number')}</span><span class="ltr-num font-medium">${emp.id_missing ? '—' : esc(emp.id_number)}</span></div>
                <div class="flex justify-between"><span class="text-ink-muted">${t('emp.nationality')}</span><span>${emp.nationality === 'Saudi' ? t('common.saudi') : bi(emp.nationality_ar, emp.nationality)}</span></div>
                <div class="flex justify-between"><span class="text-ink-muted">${t('shift.iqama_prof')}</span><span>${esc(emp.iqama_profession) || '—'}</span></div>
                <div class="flex justify-between"><span class="text-ink-muted">${t('shift.mobile')}</span><span class="ltr-num">${esc(emp.mobile) || '—'}</span></div>
                <div class="flex justify-between"><span class="text-ink-muted">${t('emp.hire_date')}</span><span class="ltr-num">${esc(emp.hire_date)}</span></div>
              </div>

              <div class="p-3.5 rounded-md bg-canvas border border-hairline space-y-2">
                <div class="font-semibold text-ink mb-2">${t('emp.contract')}</div>
                <div class="flex justify-between"><span class="text-ink-muted">${t('emp.contract_type')}</span><span>${t('emp.' + c.contract_type)}</span></div>
                <div class="flex justify-between"><span class="text-ink-muted">${t('emp.qiwa_no')}</span><span class="ltr-num font-medium">${esc(c.qiwa_contract_no)}</span></div>
                <div class="flex justify-between gap-2"><span class="text-ink-muted">${t('emp.iban')}</span><span class="ltr-num text-xs font-medium">${esc(emp.iban)}</span></div>
                <div class="flex justify-between"><span class="text-ink-muted">${t('emp.gosi_emp')}</span><span class="tabular text-red-700">${formatSAR(gosi.employee)}</span></div>
                <div class="flex justify-between"><span class="text-ink-muted">${t('emp.gosi_org')}</span><span class="tabular text-ledger">${formatSAR(gosi.employer)}</span></div>
              </div>
            </div>

            <div class="p-4 rounded-md border border-hairline">
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div><div class="text-xs text-ink-muted">${t('emp.basic')}</div><div class="font-semibold mt-0.5">${formatSAR(c.basic_salary)}</div></div>
                <div><div class="text-xs text-ink-muted">${t('emp.housing')}</div><div class="font-semibold mt-0.5">${formatSAR(c.housing_allowance)}</div></div>
                <div><div class="text-xs text-ink-muted">${t('emp.transport')}</div><div class="font-semibold mt-0.5">${formatSAR(c.transport_allowance)}</div></div>
                <div><div class="text-xs text-ink-muted">${t('emp.other')}</div><div class="font-semibold mt-0.5">${formatSAR(c.other_allowances)}</div></div>
              </div>
              <div class="mt-3 pt-3 border-t border-hairline flex justify-between text-sm font-semibold">
                <span>${t('emp.salary')}</span>
                <span class="text-ledger">${formatSAR(gross)}</span>
              </div>
            </div>
          </div>
        `,
        footerHtml: `
          ${canEdit ? `<button type="button" id="open-edit-from-view" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('common.edit')}</button>` : ''}
          <button type="button" data-modal-close class="px-4 py-2 text-sm font-medium border border-hairline rounded-md hover:bg-canvas cursor-pointer">${t('common.close')}</button>
        `,
        onMount(backdrop) {
          const editFromView = backdrop.querySelector('#open-edit-from-view');
          if (editFromView) {
            editFromView.addEventListener('click', () => openEditEmployeeModal(emp));
          }
          const saveBtn = backdrop.querySelector('#save-emp-shift-btn');
          const sel = backdrop.querySelector('#emp-shift-select');
          const bioInput = backdrop.querySelector('#emp-biotime-input');
          if (saveBtn && sel) {
            saveBtn.addEventListener('click', async () => {
              saveBtn.disabled = true;
              try {
                await api.assignEmployeeShift(emp.id, Number(sel.value), bioInput ? bioInput.value.trim() : undefined);
                closeModal();
                showToast(t('shift.updated'));
              } catch (err) {
                saveBtn.disabled = false;
                showToast(err.message, 'error');
              }
            });
          }
        },
      });
    });
  });

  document.querySelectorAll('[data-emp-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const emp = state.data.employees.find((e) => e.id === Number(btn.dataset.empEdit));
      if (emp) openEditEmployeeModal(emp);
    });
  });

  const addBtn = document.getElementById('add-emp-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      const deptOptions = state.data.departments
        .map((d) => `<option value="${Number(d.id)}">${bi(d.name_ar, d.name_en)}</option>`)
        .join('');
      const shiftOptions = state.data.shifts
        .map((s) => `<option value="${Number(s.id)}">${formatShiftOption(s)}</option>`)
        .join('');

      openModal({
        title: t('emp.add'),
        size: 'lg',
        bodyHtml: `
          <form id="create-emp-form" class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
            <div>
              <label class="block text-xs font-medium mb-1">الاسم الكامل (عربي)</label>
              <input name="full_name_ar" required placeholder="محمد عبدالله السبيعي" class="w-full px-3 py-2 border border-hairline rounded-md" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">Full Name (English)</label>
              <input name="full_name_en" required placeholder="Mohammed Abdullah Al-Subaie" class="w-full px-3 py-2 border border-hairline rounded-md" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('emp.id_number')}</label>
              <input name="id_number" required placeholder="1098765432" maxlength="10" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('emp.nationality')}</label>
              <select name="nationality" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">
                <option value="Saudi">${t('common.saudi')}</option>
                <option value="Non-Saudi">${t('common.non_saudi')}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('emp.department')}</label>
              <select name="department_id" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">${deptOptions}</select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('shift.label')}</label>
              <select name="shift_id" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">${shiftOptions}</select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('emp.job_title')}</label>
              <input name="job_title_ar" required placeholder="كاشير" class="w-full px-3 py-2 border border-hairline rounded-md" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('emp.contract_type')}</label>
              <select name="contract_type" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">
                <option value="fixed">${t('emp.fixed')}</option>
                <option value="unlimited">${t('emp.unlimited')}</option>
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-medium mb-1">${t('emp.iban')}</label>
              <input name="iban" required placeholder="SA0380000000608010167519" maxlength="24" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('emp.basic')}</label>
              <input name="basic_salary" type="number" required value="4000" min="1000" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('emp.housing')}</label>
              <input name="housing_allowance" type="number" value="1000" min="0" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('emp.transport')}</label>
              <input name="transport_allowance" type="number" value="500" min="0" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
            </div>
            <div id="emp-form-err" class="sm:col-span-2 text-xs text-red-700 hidden"></div>
          </form>
        `,
        footerHtml: `
          <button type="button" data-modal-close class="px-4 py-2 text-sm border border-hairline rounded-md hover:bg-canvas cursor-pointer">${t('common.cancel')}</button>
          <button type="submit" form="create-emp-form" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('common.save')}</button>
        `,
        onMount(backdrop) {
          const form = backdrop.querySelector('#create-emp-form');
          const errEl = backdrop.querySelector('#emp-form-err');
          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = Object.fromEntries(new FormData(form).entries());
            if (!/^[12]\d{9}$/.test(fd.id_number.trim())) {
              errEl.textContent = t('emp.id_err');
              errEl.classList.remove('hidden');
              return;
            }
            if (!/^SA[A-Za-z0-9]{22}$/i.test(fd.iban.trim())) {
              errEl.textContent = t('emp.iban_err');
              errEl.classList.remove('hidden');
              return;
            }
            try {
              await api.createEmployee(fd);
              closeModal();
              showToast(t('emp.created'));
            } catch (err) {
              errEl.textContent = err.message;
              errEl.classList.remove('hidden');
            }
          });
        },
      });
    });
  }
}
