import { t } from '../i18n.js?v=12';

export function badge(label, tone = 'neutral') {
  const tones = {
    success: 'badge-ok',
    warning: 'badge-warn',
    danger: 'badge-danger',
    info: 'badge-info',
    neutral: 'badge-neutral',
  };
  return `<span class="badge ${tones[tone] || 'badge-neutral'}">${label}</span>`;
}

export function statusBadge(status) {
  const map = {
    active: ['common.active', 'success'],
    inactive: ['common.inactive', 'neutral'],
    terminated: ['common.terminated', 'danger'],
    pending: ['common.pending', 'warning'],
    approved: ['common.approved', 'success'],
    rejected: ['common.rejected', 'danger'],
    draft: ['common.draft', 'warning'],
    paid: ['common.paid', 'success'],
    completed: ['common.completed', 'info'],
    present: ['att.present', 'success'],
    late: ['att.late_status', 'warning'],
    absent: ['att.absent', 'danger'],
    on_leave: ['att.on_leave', 'info'],
  };
  const [key, tone] = map[status] || [status, 'neutral'];
  return badge(t(key), tone);
}

export function renderTable({ columns, rows, emptyText, rowAttrs }) {
  if (!rows || rows.length === 0) {
    return `
      <div class="panel py-10 text-center text-sm text-ink-muted">
        ${emptyText || t('common.empty')}
      </div>
    `;
  }

  const head = columns
    .map((col) => `<th scope="col" class="${col.className || ''}">${col.label}</th>`)
    .join('');

  const body = rows
    .map(
      (row) => `
      <tr ${typeof rowAttrs === 'function' ? rowAttrs(row) : ''}>
        ${columns.map((col) => `<td class="${col.tdClass || ''}">${col.render(row)}</td>`).join('')}
      </tr>`
    )
    .join('');

  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>${head}</tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>
  `;
}
