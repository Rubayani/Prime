import { state, can } from '../state.js?v=14';
import { t, bi, formatTime12 } from '../i18n.js?v=14';
import { api } from '../api.js?v=14';
import { esc } from '../escape.js?v=14';
import { calculateShiftDurationHours, isOvernightShift } from '../helpers.js?v=14';
import { renderTable, badge, statusBadge } from '../components/table.js?v=14';
import { openModal, closeModal, showToast } from '../components/modal.js?v=14';

let bioCache = null; // { employees, areas, departments }
let bioSearch = '';
let bioLoading = false;

const ALL_MODULES = [
  'hr_employees',
  'hr_docs',
  'hr_attendance',
  'hr_leaves',
  'hr_loans',
  'hr_payroll',
  'admin_settings',
];
const BUILTIN_ROLES = new Set(['admin', 'hr_manager', 'accountant', 'staff']);

function roleLabel(roleKey) {
  const translated = t('role.' + roleKey);
  return translated === 'role.' + roleKey ? esc(roleKey) : translated;
}

function getAllRoleKeys() {
  const keys = new Set(['admin', 'hr_manager', 'accountant', 'staff']);
  for (const p of state.data?.role_permissions || []) {
    keys.add(p.role_key);
  }
  return Array.from(keys);
}

function openShiftModal(existingShift = null) {
  const isEdit = Boolean(existingShift);
  const startVal = existingShift?.start_time || '09:00';
  const endVal = existingShift?.end_time || '18:00';
  const graceVal = existingShift?.grace_minutes ?? 15;

  openModal({
    title: isEdit ? t('shift.edit') : t('shift.add'),
    bodyHtml: `
      <form id="shift-form" class="space-y-3.5 text-sm">
        <div>
          <label class="block text-xs font-medium mb-1">${t('shift.name_ar')}</label>
          <input name="name_ar" required value="${esc(existingShift?.name_ar || '')}" placeholder="مثال: كاشير منتصف اليوم (9 ساعات)" class="w-full px-3 py-2 border border-hairline rounded-md" />
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('shift.name_en')}</label>
          <input name="name_en" required value="${esc(existingShift?.name_en || '')}" placeholder="e.g. Cashier Midday (9h)" class="w-full px-3 py-2 border border-hairline rounded-md" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium mb-1">${t('shift.start')}</label>
            <input name="start_time" type="time" value="${esc(startVal)}" required class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">${t('shift.end')}</label>
            <input name="end_time" type="time" value="${esc(endVal)}" required class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3 items-end">
          <div>
            <label class="block text-xs font-medium mb-1">${t('shift.grace')}</label>
            <input name="grace_minutes" type="number" value="${Number(graceVal)}" min="0" max="120" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
          </div>
          <div class="px-3 py-2 rounded-md bg-canvas border border-hairline text-xs text-ink-muted">
            ${t('shift.duration')}: <span id="shift-duration-preview" class="font-semibold text-ink ltr-num">${calculateShiftDurationHours(startVal, endVal)}</span> ${t('common.hours')}
          </div>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" data-modal-close class="px-4 py-2 text-sm border border-hairline rounded-md hover:bg-canvas cursor-pointer">${t('common.cancel')}</button>
      <button type="submit" form="shift-form" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('common.save')}</button>
    `,
    onMount(backdrop) {
      const form = backdrop.querySelector('#shift-form');
      const startEl = form.querySelector('[name="start_time"]');
      const endEl = form.querySelector('[name="end_time"]');
      const preview = backdrop.querySelector('#shift-duration-preview');

      const updateDur = () => {
        preview.textContent = calculateShiftDurationHours(startEl.value, endEl.value);
      };
      startEl.addEventListener('input', updateDur);
      endEl.addEventListener('input', updateDur);

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(form).entries());
        try {
          if (isEdit) {
            await api.updateShift(existingShift.id, payload);
            showToast(t('shift.saved'));
          } else {
            await api.createShift(payload);
            showToast(t('shift.created'));
          }
          closeModal();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    },
  });
}

function openRbacModal(existingRoleKey = null) {
  const isEdit = Boolean(existingRoleKey);
  const existingPerms = new Map(
    (state.data.role_permissions || [])
      .filter((p) => p.role_key === existingRoleKey)
      .map((p) => [p.module_key, p])
  );

  const actions = ['can_view', 'can_create', 'can_edit', 'can_approve', 'can_export'];
  const rowsHtml = ALL_MODULES.map((mod) => {
    const p = existingPerms.get(mod) || {};
    return `
      <tr class="border-b border-hairline last:border-b-0">
        <td class="px-3 py-2.5 text-xs font-medium ltr-num text-ink">${esc(mod)}</td>
        ${actions
          .map(
            (act) => `
          <td class="px-3 py-2.5 text-center">
            <input type="checkbox" name="${mod}:${act}" ${p[act] ? 'checked' : ''} class="w-4 h-4 accent-ledger cursor-pointer" />
          </td>`
          )
          .join('')}
      </tr>
    `;
  }).join('');

  openModal({
    title: isEdit ? `${t('rbac.edit_role')}: ${roleLabel(existingRoleKey)}` : t('rbac.add_role'),
    size: 'lg',
    bodyHtml: `
      <form id="rbac-form" class="space-y-4 text-sm">
        <div>
          <label class="block text-xs font-medium mb-1">${t('rbac.role_key')}</label>
          <input name="role_key" required value="${esc(existingRoleKey || '')}" ${isEdit ? 'readonly' : ''} pattern="[a-z][a-z0-9_]{1,31}" placeholder="supervisor" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num ${isEdit ? 'bg-canvas text-ink-muted' : ''}" />
        </div>
        <div class="border border-hairline rounded-md overflow-x-auto">
          <table class="w-full border-collapse">
            <thead class="bg-canvas/70">
              <tr>
                <th class="px-3 py-2 text-right text-xs font-semibold text-ink-muted border-b border-hairline">${t('set.module')}</th>
                <th class="px-3 py-2 text-center text-xs font-semibold text-ink-muted border-b border-hairline">${t('set.can_view')}</th>
                <th class="px-3 py-2 text-center text-xs font-semibold text-ink-muted border-b border-hairline">${t('set.can_create')}</th>
                <th class="px-3 py-2 text-center text-xs font-semibold text-ink-muted border-b border-hairline">${t('set.can_edit')}</th>
                <th class="px-3 py-2 text-center text-xs font-semibold text-ink-muted border-b border-hairline">${t('set.can_approve')}</th>
                <th class="px-3 py-2 text-center text-xs font-semibold text-ink-muted border-b border-hairline">${t('set.can_export')}</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <div id="rbac-form-err" class="text-xs text-red-700 hidden"></div>
      </form>
    `,
    footerHtml: `
      <button type="button" data-modal-close class="px-4 py-2 text-sm border border-hairline rounded-md hover:bg-canvas cursor-pointer">${t('common.cancel')}</button>
      <button type="submit" form="rbac-form" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('common.save')}</button>
    `,
    onMount(backdrop) {
      const form = backdrop.querySelector('#rbac-form');
      const errEl = backdrop.querySelector('#rbac-form-err');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const roleKey = String(form.querySelector('[name="role_key"]').value || '').trim().toLowerCase();
        const permissions = ALL_MODULES.map((mod) => ({
          module_key: mod,
          can_view: Boolean(form.querySelector(`[name="${mod}:can_view"]`)?.checked),
          can_create: Boolean(form.querySelector(`[name="${mod}:can_create"]`)?.checked),
          can_edit: Boolean(form.querySelector(`[name="${mod}:can_edit"]`)?.checked),
          can_approve: Boolean(form.querySelector(`[name="${mod}:can_approve"]`)?.checked),
          can_export: Boolean(form.querySelector(`[name="${mod}:can_export"]`)?.checked),
        }));
        try {
          await api.saveRbac(roleKey, permissions);
          closeModal();
          showToast(t('rbac.saved'));
        } catch (err) {
          errEl.textContent = err.message;
          errEl.classList.remove('hidden');
        }
      });
    },
  });
}

function openCreateUserModal() {
  const roleOpts = getAllRoleKeys()
    .map((rk) => `<option value="${esc(rk)}" ${rk === 'hr_manager' ? 'selected' : ''}>${roleLabel(rk)}</option>`)
    .join('');

  openModal({
    title: t('user.add'),
    size: 'md',
    bodyHtml: `
      <form id="create-user-form" class="space-y-3.5 text-sm">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium mb-1">${t('login.username')}</label>
            <input name="username" required minlength="3" maxlength="32" placeholder="sara.hr" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">${t('user.role')}</label>
            <select name="role_key" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">${roleOpts}</select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium mb-1">الاسم (عربي)</label>
            <input name="full_name_ar" required placeholder="سارة العتيبي" class="w-full px-3 py-2 border border-hairline rounded-md" />
          </div>
          <div>
            <label class="block text-xs font-medium mb-1">Name (English)</label>
            <input name="full_name_en" required placeholder="Sara Al-Otaibi" class="w-full px-3 py-2 border border-hairline rounded-md" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-medium mb-1">${t('auth.new_pw')}</label>
          <input name="password" type="password" required minlength="4" autocomplete="new-password" class="w-full px-3 py-2 border border-hairline rounded-md" />
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" data-modal-close class="px-4 py-2 text-sm border border-hairline rounded-md hover:bg-canvas cursor-pointer">${t('common.cancel')}</button>
      <button type="submit" form="create-user-form" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('common.save')}</button>
    `,
    onMount(backdrop) {
      backdrop.querySelector('#create-user-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.createUser(Object.fromEntries(new FormData(e.target).entries()));
          closeModal();
          showToast(t('user.created'));
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    },
  });
}

export function renderSettings() {
  if (!can('admin_settings', 'can_view')) {
    return `<div class="bg-surface border border-hairline rounded-lg p-8 text-center text-sm text-ink-muted">${t('common.no_permission')}</div>`;
  }

  const { shifts, employees, departments, role_permissions, audit_logs, users = [] } = state.data;
  const canEdit = can('admin_settings', 'can_edit');
  const isAdmin = state.role === 'admin';

  const shiftCounts = new Map();
  for (const e of employees) {
    shiftCounts.set(e.shift_id, (shiftCounts.get(e.shift_id) || 0) + 1);
  }

  const shiftsTable = renderTable({
    columns: [
      {
        label: t('shift.label'),
        render: (s) => `
          <div class="font-medium text-ink">${bi(s.name_ar, s.name_en)}</div>
          ${isOvernightShift(s.start_time, s.end_time) ? `<div class="mt-0.5">${badge(t('shift.overnight'), 'info')}</div>` : ''}
        `,
      },
      {
        label: `${t('shift.start')} — ${t('shift.end')}`,
        render: (s) => `<span class="ltr-num font-medium text-pine-900">${esc(formatTime12(s.start_time))} – ${esc(formatTime12(s.end_time))}</span>`,
      },
      {
        label: t('shift.duration'),
        render: (s) => `<span class="ltr-num font-semibold">${calculateShiftDurationHours(s.start_time, s.end_time)}</span> <span class="text-xs text-ink-muted">${t('common.hours')}</span>`,
      },
      {
        label: t('shift.grace'),
        render: (s) => `<span class="ltr-num text-ink-muted">${Number(s.grace_minutes)}</span> <span class="text-xs text-ink-muted">${t('common.minutes')}</span>`,
      },
      {
        label: t('shift.assigned_count'),
        render: (s) => badge(`<span class="ltr-num">${shiftCounts.get(s.id) || 0}</span>`, 'neutral'),
      },
      {
        label: '',
        render: (s) => {
          if (!canEdit) return '';
          const count = shiftCounts.get(s.id) || 0;
          return `
            <div class="flex items-center gap-2 justify-end">
              <button type="button" data-shift-edit="${Number(s.id)}" class="text-xs font-medium text-ledger hover:underline cursor-pointer">${t('common.edit')}</button>
              ${
                count === 0
                  ? `<button type="button" data-shift-delete="${Number(s.id)}" class="text-xs font-medium text-red-700 hover:underline cursor-pointer">${t('shift.delete')}</button>`
                  : ''
              }
            </div>
          `;
        },
      },
    ],
    rows: shifts,
  });

  const usersSection = isAdmin
    ? `
      <section class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-sm font-semibold text-ink">${t('user.section')}</h2>
          <button id="add-user-btn" type="button" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('user.add')}</button>
        </div>
        ${renderTable({
          columns: [
            { label: t('login.username'), render: (u) => `<span class="ltr-num font-medium">${esc(u.username)}</span>` },
            { label: t('emp.name'), render: (u) => `<span class="font-medium">${bi(u.full_name_ar, u.full_name_en)}</span>` },
            { label: t('user.role'), render: (u) => badge(roleLabel(u.role_key), u.role_key === 'admin' ? 'info' : 'neutral') },
            { label: t('user.last_login'), render: (u) => `<span class="ltr-num text-xs text-ink-muted">${esc(u.last_login_at || '—')}</span>` },
            { label: t('emp.status'), render: (u) => statusBadge(u.is_active ? 'active' : 'inactive') },
            {
              label: '',
              render: (u) => `
                <div class="flex items-center gap-2 justify-end">
                  <button type="button" data-user-reset="${Number(u.id)}" data-user-name="${esc(u.username)}" class="text-xs font-medium text-ledger hover:underline cursor-pointer">${t('user.reset_pw')}</button>
                  ${
                    u.id !== state.user?.id
                      ? `<button type="button" data-user-toggle="${Number(u.id)}" data-user-active="${u.is_active ? '1' : '0'}" class="text-xs font-medium ${u.is_active ? 'text-red-700' : 'text-emerald-700'} hover:underline cursor-pointer">${u.is_active ? t('user.disable') : t('user.enable')}</button>`
                      : ''
                  }
                </div>
              `,
            },
          ],
          rows: users,
        })}
      </section>
    `
    : '';

  const deptTable = renderTable({
    columns: [
      { label: '#', render: (d) => `<span class="ltr-num text-ink-muted">${Number(d.id)}</span>` },
      { label: t('emp.department'), render: (d) => `<span class="font-medium">${bi(d.name_ar, d.name_en)}</span>` },
      { label: t('emp.status'), render: () => badge(t('common.active'), 'success') },
    ],
    rows: departments,
  });

  const check = (val) =>
    val
      ? '<span class="inline-block w-2 h-2 rounded-full bg-ledger" title="Allowed"></span>'
      : '<span class="inline-block w-2 h-2 rounded-full bg-hairline" title="Denied"></span>';

  const uniqueRbacRoles = Array.from(new Set(role_permissions.map((p) => p.role_key)));

  const rbacRolePills = isAdmin
    ? `
      <div class="flex flex-wrap items-center gap-2">
        ${uniqueRbacRoles
          .map(
            (rk) => `
          <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface border border-hairline text-xs">
            <span class="font-medium text-ink">${roleLabel(rk)}</span>
            <button type="button" data-rbac-edit="${esc(rk)}" class="text-ledger font-medium hover:underline cursor-pointer">${t('common.edit')}</button>
            ${!BUILTIN_ROLES.has(rk) ? `<button type="button" data-rbac-delete="${esc(rk)}" class="text-red-700 font-medium hover:underline cursor-pointer">${t('shift.delete')}</button>` : ''}
          </div>`
          )
          .join('')}
      </div>
    `
    : '';

  const rbacTable = renderTable({
    columns: [
      { label: t('role.label'), render: (p) => `<span class="font-medium">${roleLabel(p.role_key)}</span>` },
      { label: t('set.module'), render: (p) => `<span class="ltr-num text-xs text-ink-muted">${esc(p.module_key)}</span>` },
      { label: t('set.can_view'), render: (p) => check(p.can_view) },
      { label: t('set.can_create'), render: (p) => check(p.can_create) },
      { label: t('set.can_edit'), render: (p) => check(p.can_edit) },
      { label: t('set.can_approve'), render: (p) => check(p.can_approve) },
      { label: t('set.can_export'), render: (p) => check(p.can_export) },
    ],
    rows: role_permissions,
  });

  const auditTable = renderTable({
    columns: [
      { label: t('att.date'), render: (a) => `<span class="ltr-num text-xs text-ink-muted">${esc(a.created_at)}</span>` },
      { label: t('emp.name'), render: (a) => `<span class="font-medium">${bi(a.actor_ar, a.actor_en)}</span>` },
      { label: t('set.module'), render: (a) => badge(esc(a.action), 'neutral') },
      { label: t('leave.reason'), render: (a) => bi(a.summary_ar, a.summary_en) },
    ],
    rows: audit_logs,
  });

  const canEditBio = can('admin_settings', 'can_edit');
  const bioEmps = bioCache?.employees || [];
  const bioQ = bioSearch.trim().toLowerCase();
  const filteredBio = bioEmps.filter((b) => {
    if (!bioQ) return true;
    return `${b.emp_code} ${b.first_name} ${b.last_name} ${b.nickname}`.toLowerCase().includes(bioQ);
  });

  const bioTableHtml = bioCache
    ? renderTable({
        columns: [
          { label: t('bio.emp_code'), render: (b) => `<span class="ltr-num font-semibold text-ledger">#${esc(b.emp_code)}</span>` },
          {
            label: t('emp.name'),
            render: (b) => `
              <div class="font-medium text-ink">${esc(`${b.first_name} ${b.last_name || ''}`.trim() || '—')}</div>
              ${b.nickname ? `<div class="text-[11px] text-ink-muted">${esc(b.nickname)}</div>` : ''}
            `,
          },
          {
            label: t('bio.areas'),
            render: (b) =>
              b.areas.length
                ? `<div class="flex flex-wrap gap-1">${b.areas.map((a) => badge(esc(a.area_name), 'neutral')).join('')}</div>`
                : '<span class="text-ink-muted">—</span>',
          },
          {
            label: t('bio.fp'),
            render: (b) => `<span class="ltr-num text-xs text-ink-muted">${esc(b.fingerprint)} / ${esc(b.face)}</span>`,
          },
          {
            label: '',
            render: (b) =>
              canEditBio
                ? `<div class="flex items-center gap-2 justify-end">
                    <button type="button" data-bio-edit="${Number(b.id)}" class="text-xs font-medium text-ledger hover:underline cursor-pointer">${t('common.edit')}</button>
                    <button type="button" data-bio-del="${Number(b.id)}" class="text-xs font-medium text-red-700 hover:underline cursor-pointer">${t('shift.delete')}</button>
                  </div>`
                : '',
          },
        ],
        rows: filteredBio,
      })
    : `<div class="panel p-6 text-center text-xs text-ink-muted">${bioLoading ? t('att.syncing') : t('bio.emp_load')}</div>`;

  const biotimeSection = `
    <section class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-sm font-semibold text-ink">${esc(t('bio.emp_section'))}${bioCache ? ` <span class="ltr-num text-xs text-ink-muted">(${bioEmps.length})</span>` : ''}</h2>
        <div class="flex flex-wrap items-center gap-2">
          <button id="bio-load-btn" type="button" class="btn btn-quiet">${esc(t('bio.emp_load'))}</button>
          ${canEditBio ? `<button id="bio-add-btn" type="button" class="btn btn-primary">${esc(t('bio.emp_add'))}</button>` : ''}
        </div>
      </div>
      ${
        bioCache
          ? `<div class="flex items-center gap-2">
              <input id="bio-emp-search" type="search" value="${esc(bioSearch)}" placeholder="${esc(t('common.search'))}" class="w-full sm:w-64 px-3 py-1.5 text-sm bg-surface border border-hairline rounded-xs" />
              <span class="text-xs text-ink-muted ltr-num">${filteredBio.length} / ${bioEmps.length}</span>
            </div>`
          : ''
      }
      ${bioTableHtml}
    </section>
  `;

  return `
    <div class="space-y-6">
      <section class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-sm font-semibold text-ink">${t('set.shifts')}</h2>
          ${
            can('admin_settings', 'can_create')
              ? `<button id="add-shift-btn" type="button" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('shift.add')}</button>`
              : ''
          }
        </div>
        ${shiftsTable}
      </section>

      ${usersSection}

      ${biotimeSection}

      <section class="space-y-3">
        <h2 class="text-sm font-semibold text-ink">${t('set.departments')}</h2>
        ${deptTable}
      </section>

      <section class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-sm font-semibold text-ink">${t('set.rbac')}</h2>
          ${isAdmin ? `<button id="add-rbac-btn" type="button" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('rbac.add_role')}</button>` : ''}
        </div>
        ${rbacRolePills}
        ${rbacTable}
      </section>

      <section class="space-y-3">
        <h2 class="text-sm font-semibold text-ink">${t('set.audit')}</h2>
        ${auditTable}
      </section>
    </div>
  `;
}

export function bindSettingsEvents(rerender) {
  function openBioTimeEmpModal(existing = null) {
    const isEdit = Boolean(existing);
    const areas = bioCache?.areas?.length
      ? bioCache.areas
      : [
          { id: 2, area_name: 'برايم' },
          { id: 3, area_name: 'الاداره' },
          { id: 4, area_name: 'المستودع' },
        ];
    const selectedAreas = new Set((existing?.areas || []).map((a) => Number(a.id)));
    if (!isEdit && selectedAreas.size === 0) selectedAreas.add(2);

    const hrOpts = (state.data?.employees || [])
      .map((e) => `<option value="${esc(e.biotime_code || e.emp_code.replace(/\D/g, ''))}" data-name="${esc(e.full_name_en || e.full_name_ar)}">${esc(e.emp_code)} — ${bi(e.full_name_ar, e.full_name_en)}</option>`)
      .join('');

    openModal({
      title: isEdit ? `${t('bio.emp_edit')} (#${existing.emp_code})` : t('bio.emp_add'),
      size: 'md',
      bodyHtml: `
        <form id="biotime-emp-form" class="space-y-3.5 text-sm">
          ${
            !isEdit
              ? `<div>
                  <label class="block text-xs font-medium mb-1">${t('emp.name')} (${t('common.view')})</label>
                  <select id="bio-hr-pick" class="w-full px-3 py-2 border border-hairline rounded-xs bg-surface">
                    <option value="">— ${t('emp.name')} —</option>
                    ${hrOpts}
                  </select>
                </div>`
              : ''
          }
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium mb-1">${t('bio.emp_code')}</label>
              <input name="emp_code" required value="${esc(existing?.emp_code || '')}" class="w-full px-3 py-2 border border-hairline rounded-xs ltr-num" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('shift.mobile')}</label>
              <input name="mobile" value="${esc(existing?.mobile || '')}" class="w-full px-3 py-2 border border-hairline rounded-xs ltr-num" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium mb-1">${t('bio.first_name')}</label>
              <input name="first_name" required value="${esc(existing?.first_name || '')}" class="w-full px-3 py-2 border border-hairline rounded-xs" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('bio.last_name')}</label>
              <input name="last_name" value="${esc(existing?.last_name || '')}" class="w-full px-3 py-2 border border-hairline rounded-xs" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-medium mb-1.5">${t('bio.areas')}</label>
            <div class="flex flex-wrap gap-3">
              ${areas
                .filter((a) => Number(a.id) !== 1)
                .map(
                  (a) => `
                <label class="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                  <input type="checkbox" name="area" value="${Number(a.id)}" ${selectedAreas.has(Number(a.id)) ? 'checked' : ''} class="w-4 h-4 cursor-pointer" />
                  <span>${esc(a.area_name)}</span>
                </label>`
                )
                .join('')}
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" data-modal-close class="btn btn-quiet">${t('common.cancel')}</button>
        <button type="submit" form="biotime-emp-form" class="btn btn-primary">${t('common.save')}</button>
      `,
      onMount(backdrop) {
        const form = backdrop.querySelector('#biotime-emp-form');
        const pick = backdrop.querySelector('#bio-hr-pick');
        if (pick) {
          pick.addEventListener('change', () => {
            const opt = pick.selectedOptions[0];
            if (!pick.value) return;
            form.querySelector('[name="emp_code"]').value = pick.value;
            if (!form.querySelector('[name="first_name"]').value) {
              form.querySelector('[name="first_name"]').value = opt?.dataset?.name || '';
            }
          });
        }
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const payload = {
            emp_code: fd.get('emp_code'),
            first_name: fd.get('first_name'),
            last_name: fd.get('last_name'),
            mobile: fd.get('mobile'),
            area: fd.getAll('area').map(Number),
          };
          try {
            if (isEdit) {
              await api.updateBioTimeEmployee(existing.id, payload);
              showToast(t('bio.updated'));
            } else {
              await api.createBioTimeEmployee(payload);
              showToast(t('bio.created'));
            }
            closeModal();
            bioCache = await api.listBioTimeEmployees();
            rerender();
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      },
    });
  }

  document.getElementById('bio-load-btn')?.addEventListener('click', async () => {
    bioLoading = true;
    rerender();
    try {
      bioCache = await api.listBioTimeEmployees();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      bioLoading = false;
      rerender();
    }
  });

  document.getElementById('bio-add-btn')?.addEventListener('click', () => openBioTimeEmpModal(null));

  document.getElementById('bio-emp-search')?.addEventListener('input', (e) => {
    bioSearch = e.target.value;
    rerender();
    const el = document.getElementById('bio-emp-search');
    if (el) {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  });

  document.querySelectorAll('[data-bio-edit]').forEach((b) =>
    b.addEventListener('click', () => {
      const emp = bioCache?.employees?.find((x) => x.id === Number(b.dataset.bioEdit));
      if (emp) openBioTimeEmpModal(emp);
    })
  );

  document.querySelectorAll('[data-bio-del]').forEach((b) =>
    b.addEventListener('click', async () => {
      if (b.dataset.confirm !== '1') {
        b.dataset.confirm = '1';
        b.textContent = t('bio.confirm_del');
        return;
      }
      try {
        await api.deleteBioTimeEmployee(Number(b.dataset.bioDel));
        showToast(t('bio.deleted'), 'warning');
        bioCache = await api.listBioTimeEmployees();
        rerender();
      } catch (err) {
        showToast(err.message, 'error');
      }
    })
  );

  const addBtn = document.getElementById('add-shift-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => openShiftModal(null));
  }

  document.querySelectorAll('[data-shift-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const shift = state.data.shifts.find((s) => s.id === Number(btn.dataset.shiftEdit));
      if (shift) openShiftModal(shift);
    });
  });

  document.querySelectorAll('[data-shift-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const res = await api.deleteShift(Number(btn.dataset.shiftDelete));
      if (res.ok) {
        showToast(t('shift.deleted'), 'warning');
      } else {
        showToast(t('shift.delete_in_use'), 'error');
      }
    });
  });

  const addRbacBtn = document.getElementById('add-rbac-btn');
  if (addRbacBtn) {
    addRbacBtn.addEventListener('click', () => openRbacModal(null));
  }

  document.querySelectorAll('[data-rbac-edit]').forEach((btn) => {
    btn.addEventListener('click', () => openRbacModal(btn.dataset.rbacEdit));
  });

  document.querySelectorAll('[data-rbac-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api.deleteRbac(btn.dataset.rbacDelete);
        showToast(t('rbac.deleted'), 'warning');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  const addUserBtn = document.getElementById('add-user-btn');
  if (addUserBtn) {
    addUserBtn.addEventListener('click', openCreateUserModal);
  }

  document.querySelectorAll('[data-user-toggle]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.userToggle);
      const active = btn.dataset.userActive === '1';
      try {
        await api.updateUser(id, { is_active: !active });
        showToast(t('user.updated'));
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  document.querySelectorAll('[data-user-reset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.userReset);
      const uname = btn.dataset.userName;
      openModal({
        title: `${t('user.reset_pw')} (${uname})`,
        size: 'sm',
        bodyHtml: `
          <form id="reset-pw-form" class="space-y-3 text-sm">
            <div>
              <label class="block text-xs font-medium mb-1">${t('auth.new_pw')}</label>
              <input name="new_password" type="password" required minlength="4" autocomplete="new-password" class="w-full px-3 py-2 border border-hairline rounded-md" />
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" data-modal-close class="px-4 py-2 text-sm border border-hairline rounded-md hover:bg-canvas cursor-pointer">${t('common.cancel')}</button>
          <button type="submit" form="reset-pw-form" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('common.save')}</button>
        `,
        onMount(backdrop) {
          backdrop.querySelector('#reset-pw-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const pw = new FormData(e.target).get('new_password');
            try {
              await api.updateUser(id, { new_password: pw });
              closeModal();
              showToast(t('auth.pw_changed'));
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        },
      });
    });
  });
}
