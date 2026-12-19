import { state, can } from '../state.js?v=13';
import { t, bi, formatTime12 } from '../i18n.js?v=13';
import { api } from '../api.js?v=13';
import { esc, debounce } from '../escape.js?v=13';
import { calculateShiftDurationHours } from '../helpers.js?v=13';
import { renderTable, statusBadge, badge } from '../components/table.js?v=13';
import { openModal, closeModal, showToast } from '../components/modal.js?v=13';

function getRiyadhDate(offsetDays = 0) {
  const d = new Date(Date.now() + 3 * 3600 * 1000 + offsetDays * 86400 * 1000);
  return d.toISOString().slice(0, 10);
}

let selectedDate = getRiyadhDate(0);
let statusFilter = 'all';
let shiftFilter = 'all';
let searchQuery = '';

function parseHm(hm) {
  if (!hm || !/^\d{1,2}:\d{2}/.test(hm)) return null;
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}

function calcWorkedMinutes(checkIn, checkOut) {
  const s = parseHm(checkIn);
  const e = parseHm(checkOut);
  if (s === null || e === null) return 0;
  let diff = e - s;
  if (diff < 0) diff += 24 * 60;
  return diff;
}

function formatHmDuration(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function renderAttendance() {
  if (!can('hr_attendance', 'can_view')) {
    return `<div class="bg-surface border border-hairline rounded-lg p-8 text-center text-sm text-ink-muted">${t('common.no_permission')}</div>`;
  }

  const { attendance, attendance_notes, employees, shifts, leaves, biotime_status } = state.data;
  const activeEmps = employees.filter((e) => e.status === 'active');
  const shiftMap = new Map(shifts.map((s) => [s.id, s]));
  const noteByEmp = new Map(
    (attendance_notes || [])
      .filter((n) => n.work_date === selectedDate)
      .map((n) => [n.employee_id, n])
  );

  const dayLogs = attendance.filter((a) => a.work_date === selectedDate);
  const logByEmp = new Map();
  const unlinkedLogs = [];
  for (const log of dayLogs) {
    if (log.employee_id) {
      if (!logByEmp.has(log.employee_id)) logByEmp.set(log.employee_id, log);
    } else {
      unlinkedLogs.push(log);
    }
  }

  const onLeaveSet = new Set(
    (leaves || [])
      .filter((l) => l.status === 'approved' && l.start_date <= selectedDate && l.end_date >= selectedDate)
      .map((l) => l.employee_id)
  );

  const roster = activeEmps.map((emp) => {
    const log = logByEmp.get(emp.id) || null;
    const shift = shiftMap.get(emp.shift_id) || null;
    let status = 'absent';
    if (log) {
      status = log.status || 'present';
    } else if (onLeaveSet.has(emp.id)) {
      status = 'on_leave';
    }

    const workedMin = log ? calcWorkedMinutes(log.check_in, log.check_out) : 0;
    const shiftMin = shift ? Math.round(calculateShiftDurationHours(shift.start_time, shift.end_time) * 60) : 0;
    const leftEarly = Boolean(log && workedMin > 0 && shiftMin > 0 && workedMin < shiftMin - 10);
    const completedWork = Boolean(log && workedMin > 0 && (!shiftMin || workedMin >= shiftMin - 10));

    return { emp, shift, log, status, workedMin, shiftMin, leftEarly, completedWork, note: noteByEmp.get(emp.id) || null };
  });

  const counts = {
    all: roster.length,
    present: roster.filter((r) => r.status === 'present').length,
    late: roster.filter((r) => r.status === 'late').length,
    left_early: roster.filter((r) => r.leftEarly).length,
    absent: roster.filter((r) => r.status === 'absent').length,
    on_leave: roster.filter((r) => r.status === 'on_leave').length,
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = roster.filter((r) => {
    if (statusFilter === 'left_early') {
      if (!r.leftEarly) return false;
    } else if (statusFilter !== 'all' && r.status !== statusFilter) {
      return false;
    }
    if (shiftFilter !== 'all' && String(r.emp.shift_id) !== String(shiftFilter)) return false;
    if (q) {
      const hay = `${r.emp.emp_code} ${r.emp.full_name_ar} ${r.emp.full_name_en} ${r.emp.job_title_ar} ${r.emp.biotime_code || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const tableHtml = renderTable({
    columns: [
      {
        label: t('emp.name'),
        render: (r) => `
          <div class="font-medium text-ink">${bi(r.emp.full_name_ar, r.emp.full_name_en)}</div>
          <div class="text-[11px] text-ink-muted">${bi(r.emp.job_title_ar, r.emp.job_title_en)} · <span class="ltr-num">${esc(r.emp.emp_code)}${r.emp.biotime_code ? ` · #${esc(r.emp.biotime_code)}` : ''}</span></div>
        `,
      },
      {
        label: t('shift.label'),
        render: (r) =>
          r.shift
            ? `<div class="text-xs font-medium">${bi(r.shift.name_ar, r.shift.name_en)}</div><div class="text-[11px] text-ink-muted ltr-num">${esc(formatTime12(r.shift.start_time))} – ${esc(formatTime12(r.shift.end_time))}</div>`
            : '<span class="text-xs text-ink-muted">—</span>',
      },
      {
        label: t('emp.status'),
        render: (r) => {
          const noteTone = r.note?.note_type === 'unexcused_absence' ? 'danger' : r.note?.note_type === 'early_exit' ? 'warning' : 'info';
          return `
            <div>${statusBadge(r.status)}</div>
            ${r.note ? `<div class="mt-1 flex flex-col gap-0.5">${badge(t('att.note_' + r.note.note_type), noteTone)}<span class="text-[11px] text-ink-muted truncate max-w-[180px]" title="${esc(r.note.reason)}">${esc(r.note.reason)}</span></div>` : ''}
          `;
        },
      },
      { label: t('att.checkin'), render: (r) => `<span class="ltr-num font-medium">${r.log ? esc(formatTime12(r.log.check_in)) : '—'}</span>` },
      { label: t('att.checkout'), render: (r) => `<span class="ltr-num">${r.log ? esc(formatTime12(r.log.check_out)) : '—'}</span>` },
      {
        label: t('att.late'),
        render: (r) =>
          r.log && r.log.late_minutes > 0
            ? `<span class="ltr-num text-amber-700 font-medium">${Number(r.log.late_minutes)}</span>`
            : '<span class="text-ink-muted">—</span>',
      },
      {
        label: t('att.work_hours'),
        render: (r) => {
          if (!r.log || r.workedMin <= 0) return '<span class="text-ink-muted">—</span>';
          const dur = `<span class="ltr-num font-semibold text-ink">${formatHmDuration(r.workedMin)}</span>`;
          if (r.leftEarly) {
            const shortMin = r.shiftMin - r.workedMin;
            return `<div class="flex items-center gap-1.5">${dur}${badge(`${t('att.left_early')} (-${formatHmDuration(shortMin)})`, 'warning')}</div>`;
          }
          if (r.completedWork) {
            return `<div class="flex items-center gap-1.5">${dur}${badge(t('att.completed_work'), 'success')}</div>`;
          }
          return dur;
        },
      },
      {
        label: t('att.terminal'),
        render: (r) => {
          if (!r.log) return '<span class="text-ink-muted">—</span>';
          return r.log.source === 'biotime'
            ? badge(esc(r.log.terminal_alias || 'BioTime'), 'info')
            : badge(t('att.manual'), 'neutral');
        },
      },
      {
        label: t('att.biotime_code'),
        render: (r) =>
          r.emp.biotime_code
            ? `<span class="text-[11px] text-ink-muted ltr-num">#${esc(r.emp.biotime_code)}</span>`
            : `<span class="text-[11px] text-amber-700">${esc(t('att.unlinked'))}</span>`,
      },
    ],
    rows: filtered,
    rowAttrs: (r) => `data-att-row="${Number(r.emp.id)}" class="cursor-pointer"`,
  });

  const bio = biotime_status || {};
  const todayStr = getRiyadhDate(0);
  const yestStr = getRiyadhDate(-1);

  const statusTabs = [
    ['all', 'common.all', counts.all],
    ['present', 'att.present', counts.present],
    ['late', 'att.late_status', counts.late],
    ['left_early', 'att.left_early', counts.left_early],
    ['absent', 'att.absent', counts.absent],
    ['on_leave', 'att.on_leave', counts.on_leave],
  ];

  const unlinkedHtml =
    unlinkedLogs.length > 0 && can('hr_employees', 'can_edit')
      ? `
      <details class="bg-surface border border-hairline rounded-lg overflow-hidden">
        <summary class="px-4 py-3 text-xs font-semibold text-amber-800 bg-amber-50/60 cursor-pointer flex items-center justify-between">
          <span>${t('att.unlinked_section')} (<span class="ltr-num">${unlinkedLogs.length}</span>)</span>
          <span class="text-[11px] font-normal text-ink-muted">${t('common.view')}</span>
        </summary>
        <div class="divide-y divide-hairline">
          ${unlinkedLogs
            .map(
              (u) => `
            <div class="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span class="font-medium text-ink">${esc(u.bio_name || '—')}</span>
                <span class="ltr-num text-ink-muted mr-2">#${esc(u.biotime_code)}</span>
                <span class="ltr-num text-ink-muted mr-2">${esc(formatTime12(u.check_in))} – ${esc(formatTime12(u.check_out))}</span>
                ${u.terminal_alias ? badge(esc(u.terminal_alias), 'info') : ''}
              </div>
              <button type="button" data-link-badge="${esc(u.biotime_code)}" data-link-name="${esc(u.bio_name || '')}" class="px-2.5 py-1 text-xs font-medium text-ledger bg-ledger-soft hover:bg-emerald-100 rounded cursor-pointer">${t('att.link_emp')}</button>
            </div>`
            )
            .join('')}
        </div>
      </details>
    `
      : '';

  return `
    <div class="space-y-4">
      <div class="bg-surface border border-hairline rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3 text-xs">
          <span class="inline-flex items-center gap-1.5 font-semibold text-pine-900">
            <span class="w-2 h-2 rounded-full ${bio.configured && !bio.last_error ? 'bg-ledger' : 'bg-amber-500'}"></span>
            ${t('att.biotime_live')}
          </span>
          <span class="text-ink-muted">${t('att.last_sync')}: <strong class="ltr-num text-ink">${esc(bio.last_sync || '—')}</strong></span>
          <span class="text-ink-muted"><strong class="ltr-num text-ink">${Number(bio.total_punches || 0)}</strong> ${t('att.punches')}</span>
          ${bio.last_error ? `<span class="text-red-700 ltr-num">${esc(bio.last_error)}</span>` : ''}
        </div>
        <div class="flex items-center gap-2">
          ${
            can('hr_attendance', 'can_create')
              ? `<button id="biotime-sync-btn" type="button" class="px-3.5 py-1.5 text-xs font-semibold text-pine-900 bg-ledger-soft hover:bg-emerald-100 border border-ledger/25 rounded-md cursor-pointer transition-colors">${t('att.sync_now')}</button>
                 <button id="log-att-btn" type="button" class="px-3.5 py-1.5 text-xs font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('att.add')}</button>`
              : ''
          }
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="inline-flex flex-wrap items-center rounded-md border border-hairline bg-surface p-0.5 text-xs font-medium gap-0.5">
          ${statusTabs
            .map(
              ([id, key, cnt]) => `
            <button type="button" data-att-status="${id}" class="px-3 py-1.5 rounded-xs cursor-pointer transition-colors flex items-center gap-1.5 ${
              statusFilter === id ? 'bg-ledger text-white font-semibold' : 'text-ink-muted hover:text-ink hover:bg-canvas'
            }">
              <span>${t(key)}</span>
              <span class="ltr-num text-[11px] px-1.5 py-0.2 rounded-xs ${statusFilter === id ? 'bg-black/15' : 'bg-canvas text-ink'}">${cnt}</span>
            </button>`
            )
            .join('')}
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" data-att-quickdate="${todayStr}" class="px-2.5 py-1.5 text-xs rounded-xs border cursor-pointer ${
            selectedDate === todayStr ? 'bg-ledger text-white border-ledger font-semibold' : 'bg-surface text-ink border-hairline hover:bg-canvas'
          }">${t('att.today')}</button>
          <button type="button" data-att-quickdate="${yestStr}" class="px-2.5 py-1.5 text-xs rounded-xs border cursor-pointer ${
            selectedDate === yestStr ? 'bg-ledger text-white border-ledger font-semibold' : 'bg-surface text-ink border-hairline hover:bg-canvas'
          }">${t('att.yesterday')}</button>
          <input id="att-date-filter" type="date" value="${esc(selectedDate)}" class="px-2.5 py-1.5 text-xs bg-surface border border-hairline rounded-xs ltr-num" />
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <input id="att-search" type="search" value="${esc(searchQuery)}" placeholder="${t('common.search')}" class="w-full sm:w-64 px-3 py-2 text-sm bg-surface border border-hairline rounded-xs" />
        <select id="att-shift-filter" class="px-3 py-2 text-sm bg-surface border border-hairline rounded-xs cursor-pointer">
          <option value="all" ${shiftFilter === 'all' ? 'selected' : ''}>${t('shift.label')}: ${t('common.all')}</option>
          ${shifts.map((s) => `<option value="${Number(s.id)}" ${String(shiftFilter) === String(s.id) ? 'selected' : ''}>${bi(s.name_ar, s.name_en)}</option>`).join('')}
        </select>
        <span class="text-xs text-ink-muted ltr-num">${filtered.length} / ${roster.length}</span>
      </div>

      ${tableHtml}

      ${unlinkedHtml}
    </div>
  `;
}

export function bindAttendanceEvents(rerender) {
  document.querySelectorAll('[data-att-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      statusFilter = btn.dataset.attStatus;
      rerender();
    });
  });

  document.querySelectorAll('[data-att-quickdate]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedDate = btn.dataset.attQuickdate;
      rerender();
    });
  });

  const dateInput = document.getElementById('att-date-filter');
  if (dateInput) {
    dateInput.addEventListener('change', (e) => {
      if (e.target.value) {
        selectedDate = e.target.value;
        rerender();
      }
    });
  }

  const search = document.getElementById('att-search');
  if (search) {
    const onSearch = debounce((val) => {
      searchQuery = val;
      rerender();
      const input = document.getElementById('att-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }, 150);
    search.addEventListener('input', (e) => onSearch(e.target.value));
  }

  const shFilter = document.getElementById('att-shift-filter');
  if (shFilter) {
    shFilter.addEventListener('change', (e) => {
      shiftFilter = e.target.value;
      rerender();
    });
  }

  const syncBtn = document.getElementById('biotime-sync-btn');
  if (syncBtn) {
    syncBtn.addEventListener('click', async () => {
      syncBtn.disabled = true;
      syncBtn.textContent = t('att.syncing');
      try {
        const res = await api.syncBioTimeNow(0);
        showToast(`${t('att.synced_toast')} (+${res.inserted || 0})`);
      } catch (err) {
        showToast(err.message, 'error');
        rerender();
      }
    });
  }

// Cross-script Arabic <-> English phonetic & token matcher for BioTime linking
const AR_LATIN_MAP = {
  ا: 'a', أ: 'a', إ: 'a', آ: 'a', ى: 'a', ع: 'a',
  ب: 'b', ت: 't', ط: 't', ث: 'th', ج: 'j', ح: 'h', ه: 'h', ة: 'h',
  خ: 'kh', د: 'd', ض: 'd', ذ: 'z', ز: 'z', ظ: 'z', ر: 'r',
  س: 's', ص: 's', ش: 'sh', غ: 'gh', ف: 'f', ق: 'q', ك: 'k',
  ل: 'l', م: 'm', ن: 'n', و: 'w', ؤ: 'w', ي: 'y', ئ: 'y',
};

function normArabic(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^a-z0-9\u0600-\u06FF\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toLatinPhonetic(str) {
  let out = '';
  for (const ch of normArabic(str)) {
    out += AR_LATIN_MAP[ch] || ch;
  }
  return out
    .replace(/\b(al|el)-?/g, ' ')
    .replace(/ph/g, 'f')
    .replace(/kh/g, 'h')
    .replace(/gh/g, 'g')
    .replace(/sh/g, 's')
    .replace(/th/g, 't')
    .replace(/q/g, 'k')
    .replace(/z/g, 'z')
    .replace(/oo|ou/g, 'u')
    .replace(/ee|ea/g, 'i')
    .replace(/(.)\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function consonantSkeleton(str) {
  return toLatinPhonetic(str).replace(/[aeiouwy\s]/g, '');
}

function editSim(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) {
    return Math.min(a.length, b.length) / Math.max(a.length, b.length) * 0.92;
  }
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return Math.max(0, 1 - dp[m][n] / Math.max(m, n));
}

function scoreNameMatch(emp, bioName) {
  if (!bioName) return 0;
  const empNorm = normArabic(`${emp.full_name_ar || ''} ${emp.full_name_en || ''}`);
  const bioNorm = normArabic(bioName);
  const empTokens = new Set([
    ...empNorm.split(' ').filter((w) => w.length >= 2),
    ...toLatinPhonetic(empNorm).split(' ').filter((w) => w.length >= 2),
  ]);
  const bioTokens = [
    ...bioNorm.split(' ').filter((w) => w.length >= 2),
    ...toLatinPhonetic(bioNorm).split(' ').filter((w) => w.length >= 2),
  ];
  if (!empTokens.size || !bioTokens.length) return 0;

  let bestTokenScore = 0;
  let matchedCount = 0;
  for (const bt of bioTokens) {
    const bSkel = consonantSkeleton(bt);
    let localBest = 0;
    for (const et of empTokens) {
      if (bt === et) {
        localBest = 1;
        break;
      }
      const s1 = editSim(bt, et);
      const s2 = bSkel.length >= 2 ? editSim(bSkel, consonantSkeleton(et)) * 0.95 : 0;
      localBest = Math.max(localBest, s1, s2);
    }
    if (localBest >= 0.72) matchedCount += 1;
    bestTokenScore = Math.max(bestTokenScore, localBest);
  }
  const coverage = matchedCount / Math.max(1, bioNorm.split(' ').length);
  const score = Math.round((bestTokenScore * 0.72 + Math.min(1, coverage) * 0.28) * 100);
  return Math.min(99, score);
}

  document.querySelectorAll('[data-att-row]').forEach((tr) => {
    tr.addEventListener('click', () => {
      const emp = state.data.employees.find((e) => e.id === Number(tr.dataset.attRow));
      if (!emp) return;

      const canEditBio = can('hr_employees', 'can_edit');
      const canEditNote = can('hr_attendance', 'can_create') || can('hr_attendance', 'can_edit');
      if (!canEditBio && !canEditNote) return;

      const existingNote = (state.data.attendance_notes || []).find(
        (n) => n.employee_id === emp.id && n.work_date === selectedDate
      );
      const hasLog = (state.data.attendance || []).some(
        (a) => a.employee_id === emp.id && a.work_date === selectedDate
      );
      const defaultType = existingNote?.note_type || (hasLog ? 'early_exit' : 'excused_absence');

      const badges = (state.data.unlinked_biotime_badges || []).map((b) => ({
        ...b,
        score: scoreNameMatch(emp, b.bio_name),
      }));
      const topEstimates = [...badges]
        .filter((b) => b.score >= 55)
        .sort((a, b) => b.score - a.score || b.punch_count - a.punch_count)
        .slice(0, 4);

      const renderBadgeRows = (list) =>
        list.length
          ? list
              .map(
                (b) => `
              <button type="button" data-pick-badge="${esc(b.biotime_code)}" class="w-full px-3 py-2 text-start flex items-center justify-between gap-2 border-b border-hairline last:border-b-0 hover:bg-canvas cursor-pointer">
                <div class="min-w-0">
                  <div class="text-xs font-semibold text-ink truncate">${esc(b.bio_name || '—')}</div>
                  <div class="text-[11px] text-ink-muted ltr-num">#${esc(b.biotime_code)} · ${Number(b.punch_count)} ${esc(t('att.punches'))}</div>
                </div>
                ${b.score >= 55 ? `<span class="badge ${b.score >= 80 ? 'badge-ok' : 'badge-warn'} ltr-num">${b.score}%</span>` : ''}
              </button>`
              )
              .join('')
          : `<div class="px-3 py-4 text-center text-xs text-ink-muted">${esc(t('common.empty'))}</div>`;

      const noteSectionHtml = canEditNote
        ? `
          <form id="att-note-form" class="space-y-3 text-sm pb-4 border-b border-hairline">
            <div class="text-xs font-bold text-ink">${esc(t('att.reason_title'))} (${esc(selectedDate)})</div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('att.note_type')}</label>
              <select name="note_type" class="w-full px-3 py-2 border border-hairline rounded-xs bg-surface">
                ${['excused_absence', 'unexcused_absence', 'early_exit', 'sick', 'other']
                  .map((nt) => `<option value="${nt}" ${defaultType === nt ? 'selected' : ''}>${t('att.note_' + nt)}</option>`)
                  .join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('leave.reason')}</label>
              <textarea name="reason" rows="2" maxlength="300" placeholder="${esc(t('att.reason_placeholder'))}" class="w-full px-3 py-2 border border-hairline rounded-xs">${esc(existingNote?.reason || '')}</textarea>
            </div>
            <div class="flex justify-end">
              <button type="submit" class="btn btn-primary">${esc(t('common.save'))}</button>
            </div>
          </form>
        `
        : '';

      const bioSectionHtml = canEditBio
        ? `
          <form id="connect-emp-form" class="space-y-3 text-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-ink">${esc(emp.biotime_code ? t('att.change_bio') : t('att.connect_biotime'))}</span>
              ${emp.biotime_code ? `<button type="button" id="unlink-bio-btn" class="text-xs font-semibold text-red-700 hover:underline cursor-pointer">${esc(t('att.unlink_bio'))}</button>` : ''}
            </div>
            ${
              topEstimates.length
                ? `<div>
                    <div class="text-xs font-medium text-ink-muted mb-1">${esc(t('att.estimated_matches'))}</div>
                    <div class="border border-hairline rounded-xs overflow-hidden bg-surface">
                      ${renderBadgeRows(topEstimates)}
                    </div>
                  </div>`
                : ''
            }
            ${
              badges.length
                ? `<div>
                    <label class="block text-xs font-medium mb-1">${esc(t('att.all_unlinked_badges'))} (${badges.length})</label>
                    <input id="connect-badge-search" type="search" placeholder="${esc(t('att.search_badge'))}" class="w-full px-3 py-1.5 mb-1.5 text-xs border border-hairline rounded-xs bg-surface" />
                    <div id="connect-badge-list" class="border border-hairline rounded-xs max-h-40 overflow-y-auto bg-surface">
                      ${renderBadgeRows(badges)}
                    </div>
                  </div>`
                : ''
            }
            <div class="flex items-end gap-2">
              <div class="flex-1">
                <label class="block text-xs font-medium mb-1">${t('att.or_enter_badge')}</label>
                <input id="connect-badge-input" name="biotime_code" required value="${emp.biotime_code ? esc(emp.biotime_code) : topEstimates[0] ? esc(topEstimates[0].biotime_code) : ''}" placeholder="e.g. 1, 10, 100001" class="w-full px-3 py-2 border border-hairline rounded-xs ltr-num" />
              </div>
              <button type="submit" class="btn btn-primary">${esc(t('common.save'))}</button>
            </div>
          </form>
        `
        : '';

      openModal({
        title: `${bi(emp.full_name_ar, emp.full_name_en)} (${esc(emp.emp_code)})`,
        size: 'md',
        bodyHtml: `<div class="space-y-4">${noteSectionHtml}${bioSectionHtml}</div>`,
        footerHtml: `<button type="button" data-modal-close class="btn btn-quiet">${t('common.close')}</button>`,
        onMount(backdrop) {
          backdrop.querySelector('#att-note-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = Object.fromEntries(new FormData(e.target).entries());
            try {
              await api.saveAttendanceNote({
                employee_id: emp.id,
                work_date: selectedDate,
                note_type: fd.note_type,
                reason: fd.reason,
              });
              closeModal();
              showToast(t('att.note_saved'));
            } catch (err) {
              showToast(err.message, 'error');
            }
          });

          const inp = backdrop.querySelector('#connect-badge-input');
          const searchInp = backdrop.querySelector('#connect-badge-search');
          const listEl = backdrop.querySelector('#connect-badge-list');

          backdrop.querySelector('#unlink-bio-btn')?.addEventListener('click', async () => {
            try {
              await api.assignEmployeeShift(emp.id, emp.shift_id, '');
              closeModal();
              showToast(t('att.unlinked_toast'), 'warning');
            } catch (err) {
              showToast(err.message, 'error');
            }
          });

          const bindPickers = (container) => {
            container.querySelectorAll('[data-pick-badge]').forEach((row) => {
              row.addEventListener('click', () => {
                if (!inp) return;
                inp.value = row.dataset.pickBadge;
                inp.focus();
              });
            });
          };
          bindPickers(backdrop);

          if (searchInp && listEl) {
            searchInp.addEventListener('input', () => {
              const q = searchInp.value.trim().toLowerCase();
              const qPhon = toLatinPhonetic(q);
              const filtered = badges.filter((b) => {
                if (!q) return true;
                const hay = `${b.biotime_code} ${b.bio_name || ''} ${toLatinPhonetic(b.bio_name || '')}`.toLowerCase();
                return hay.includes(q) || (qPhon && hay.includes(qPhon));
              });
              listEl.innerHTML = renderBadgeRows(filtered);
              bindPickers(listEl);
            });
          }

          backdrop.querySelector('#connect-emp-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const code = inp?.value.trim();
            if (!code) return;
            try {
              await api.assignEmployeeShift(emp.id, emp.shift_id, code);
              closeModal();
              showToast(t('att.linked_toast'));
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        },
      });
    });
  });

  document.querySelectorAll('[data-link-badge]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.dataset.linkBadge;
      const bioName = btn.dataset.linkName;
      const scoredEmps = state.data.employees
        .map((e) => ({ ...e, score: scoreNameMatch(e, bioName) }))
        .sort((a, b) => b.score - a.score);

      const renderEmpRows = (list) =>
        list.length
          ? list
              .map(
                (e) => `
              <button type="button" data-pick-emp="${Number(e.id)}" class="w-full px-3 py-2 text-start flex items-center justify-between gap-2 border-b border-hairline last:border-b-0 hover:bg-canvas cursor-pointer">
                <div class="min-w-0">
                  <div class="text-xs font-semibold text-ink truncate">${bi(e.full_name_ar, e.full_name_en)}</div>
                  <div class="text-[11px] text-ink-muted ltr-num">${esc(e.emp_code)}${e.biotime_code ? ` · #${esc(e.biotime_code)}` : ''}</div>
                </div>
                ${e.score >= 55 ? `<span class="badge ${e.score >= 80 ? 'badge-ok' : 'badge-warn'} ltr-num">${e.score}%</span>` : ''}
              </button>`
              )
              .join('')
          : `<div class="px-3 py-4 text-center text-xs text-ink-muted">${esc(t('common.empty'))}</div>`;

      openModal({
        title: `${t('att.link_emp')}: ${bioName || ''} (#${code})`,
        size: 'md',
        bodyHtml: `
          <form id="link-badge-form" class="space-y-3 text-sm">
            <div class="text-xs text-ink-muted">${t('att.biotime_code')}: <strong class="ltr-num text-ink">#${esc(code)}</strong> (${esc(bioName || '—')})</div>
            <div>
              <input id="link-emp-search" type="search" placeholder="${esc(t('att.search_emp'))}" class="w-full px-3 py-1.5 mb-1.5 text-xs border border-hairline rounded-xs bg-surface" />
              <div id="link-emp-list" class="border border-hairline rounded-xs max-h-60 overflow-y-auto bg-surface">
                ${renderEmpRows(scoredEmps)}
              </div>
              <input type="hidden" id="link-emp-id" name="employee_id" value="${scoredEmps[0] ? Number(scoredEmps[0].id) : ''}" />
              <div id="link-emp-selected" class="mt-2 text-xs font-semibold text-ledger">${scoredEmps[0] ? `${esc(scoredEmps[0].emp_code)} — ${bi(scoredEmps[0].full_name_ar, scoredEmps[0].full_name_en)}` : ''}</div>
            </div>
          </form>
        `,
        footerHtml: `
          <button type="button" data-modal-close class="btn btn-quiet">${t('common.cancel')}</button>
          <button type="submit" form="link-badge-form" class="btn btn-primary">${t('common.save')}</button>
        `,
        onMount(backdrop) {
          const searchInp = backdrop.querySelector('#link-emp-search');
          const listEl = backdrop.querySelector('#link-emp-list');
          const hiddenId = backdrop.querySelector('#link-emp-id');
          const selLabel = backdrop.querySelector('#link-emp-selected');

          const bindEmpPickers = (container) => {
            container.querySelectorAll('[data-pick-emp]').forEach((row) => {
              row.addEventListener('click', () => {
                const e = state.data.employees.find((x) => x.id === Number(row.dataset.pickEmp));
                if (!e) return;
                hiddenId.value = String(e.id);
                selLabel.innerHTML = `${esc(e.emp_code)} — ${bi(e.full_name_ar, e.full_name_en)}`;
              });
            });
          };
          bindEmpPickers(backdrop);

          searchInp?.addEventListener('input', () => {
            const q = searchInp.value.trim().toLowerCase();
            const qPhon = toLatinPhonetic(q);
            const filtered = scoredEmps.filter((e) => {
              if (!q) return true;
              const hay = `${e.emp_code} ${e.full_name_ar} ${e.full_name_en} ${toLatinPhonetic(e.full_name_ar)}`.toLowerCase();
              return hay.includes(q) || (qPhon && hay.includes(qPhon));
            });
            listEl.innerHTML = renderEmpRows(filtered);
            bindEmpPickers(listEl);
          });

          backdrop.querySelector('#link-badge-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const empId = Number(hiddenId.value);
            const emp = state.data.employees.find((x) => x.id === empId);
            if (!emp) return;
            try {
              await api.assignEmployeeShift(emp.id, emp.shift_id, code);
              closeModal();
              showToast(t('att.linked_toast'));
            } catch (err) {
              showToast(err.message, 'error');
            }
          });
        },
      });
    });
  });

  const btn = document.getElementById('log-att-btn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const activeEmps = state.data.employees.filter((e) => e.status === 'active');
    const shiftMap = new Map(state.data.shifts.map((s) => [s.id, s]));
    const firstEmp = activeEmps[0];
    const firstShift = firstEmp ? shiftMap.get(firstEmp.shift_id) : state.data.shifts[0];

    const empOpts = activeEmps
      .map((e) => `<option value="${Number(e.id)}">${esc(e.emp_code)} — ${bi(e.full_name_ar, e.full_name_en)}</option>`)
      .join('');

    openModal({
      title: t('att.add'),
      bodyHtml: `
        <form id="att-form" class="space-y-3.5 text-sm">
          <div>
            <label class="block text-xs font-medium mb-1">${t('emp.name')}</label>
            <select name="employee_id" id="att-emp-sel" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">${empOpts}</select>
          </div>
          <div id="att-shift-banner" class="px-3.5 py-2 rounded-md bg-ledger-soft/60 border border-ledger/20 text-xs text-pine-900 flex items-center justify-between">
            <span>${t('shift.assign_title')}: <strong id="att-shift-name">${firstShift ? bi(firstShift.name_ar, firstShift.name_en) : '—'}</strong></span>
            <span id="att-shift-time" class="ltr-num font-semibold">${firstShift ? `${esc(firstShift.start_time)} – ${esc(firstShift.end_time)}` : ''}</span>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium mb-1">${t('att.date')}</label>
              <input name="work_date" type="date" value="${esc(selectedDate)}" required class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('emp.status')}</label>
              <select name="status" id="att-status-sel" class="w-full px-3 py-2 border border-hairline rounded-md bg-surface">
                <option value="present">${t('att.present')}</option>
                <option value="late">${t('att.late_status')}</option>
                <option value="absent">${t('att.absent')}</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium mb-1">${t('att.checkin')}</label>
              <input name="check_in" id="att-in" type="time" value="${esc(firstShift?.start_time || '09:00')}" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('att.checkout')}</label>
              <input name="check_out" id="att-out" type="time" value="${esc(firstShift?.end_time || '17:00')}" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium mb-1">${t('att.late')}</label>
              <input name="late_minutes" id="att-late" type="number" value="0" min="0" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">${t('att.overtime')}</label>
              <input name="overtime_minutes" id="att-ot" type="number" value="0" min="0" class="w-full px-3 py-2 border border-hairline rounded-md ltr-num" />
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" data-modal-close class="px-4 py-2 text-sm border border-hairline rounded-md hover:bg-canvas cursor-pointer">${t('common.cancel')}</button>
        <button type="submit" form="att-form" class="px-4 py-2 text-sm font-semibold text-white bg-ledger hover:bg-ledger-hover rounded-md cursor-pointer">${t('common.save')}</button>
      `,
      onMount(backdrop) {
        const empSel = backdrop.querySelector('#att-emp-sel');
        const shiftNameEl = backdrop.querySelector('#att-shift-name');
        const shiftTimeEl = backdrop.querySelector('#att-shift-time');
        const inEl = backdrop.querySelector('#att-in');
        const outEl = backdrop.querySelector('#att-out');
        const lateEl = backdrop.querySelector('#att-late');
        const otEl = backdrop.querySelector('#att-ot');
        const statusSel = backdrop.querySelector('#att-status-sel');

        const getSelectedShift = () => {
          const emp = activeEmps.find((e) => e.id === Number(empSel.value));
          return emp ? shiftMap.get(emp.shift_id) : null;
        };

        const recalc = () => {
          const sh = getSelectedShift();
          const { late_minutes, overtime_minutes } = calculateAttendanceMetrics(inEl.value, outEl.value, sh);
          lateEl.value = late_minutes;
          otEl.value = overtime_minutes;
          if (statusSel.value !== 'absent') {
            statusSel.value = late_minutes > 0 ? 'late' : 'present';
          }
        };

        empSel.addEventListener('change', () => {
          const sh = getSelectedShift();
          if (sh) {
            shiftNameEl.textContent = state.lang === 'en' ? sh.name_en || sh.name_ar : sh.name_ar;
            shiftTimeEl.textContent = `${sh.start_time} – ${sh.end_time}`;
            inEl.value = sh.start_time;
            outEl.value = sh.end_time;
            recalc();
          }
        });

        inEl.addEventListener('input', recalc);
        outEl.addEventListener('input', recalc);

        backdrop.querySelector('#att-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await api.logAttendance(Object.fromEntries(new FormData(e.target).entries()));
            closeModal();
            showToast(t('att.logged'));
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      },
    });
  });
}
