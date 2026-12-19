// Built-in ZKTeco BioTime 8.5 -> Local SQLite HR Sync
// Hardened & optimized: WAL-friendly zero-churn polling + overnight shift pairing.

import {
  db,
  calculateAttendanceMetrics,
  isOvernightShift,
  rebuildDraftPayrollRun,
  nowRiyadhStamp,
  getMeta,
  setMeta,
  appendAudit,
  runtimeBioTime,
} from './db.mjs';

const BIOTIME_URL = (process.env.BIOTIME_URL || 'http://192.168.1.41:8081').replace(/\/+$/, '');
const BIOTIME_USERNAME = process.env.BIOTIME_USERNAME || '';
const BIOTIME_PASSWORD = process.env.BIOTIME_PASSWORD || '';

function normalizeArabic(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/\s+/g, ' ');
}

function addDays(isoDate, delta) {
  const d = new Date(isoDate + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function matchEmployeeId(biotimeCode, bioName) {
  const code = String(biotimeCode || '').trim();
  if (!code) return null;

  const byBio = db.prepare(`SELECT id FROM hr_employees WHERE biotime_code = ?`).get(code);
  if (byBio) return byBio.id;

  const byEmp = db.prepare(`SELECT id FROM hr_employees WHERE emp_code = ?`).get(code);
  if (byEmp) {
    db.prepare(`UPDATE hr_employees SET biotime_code = ? WHERE id = ?`).run(code, byEmp.id);
    return byEmp.id;
  }

  const normBio = normalizeArabic(bioName);
  if (normBio && normBio.length >= 4) {
    const bioTokens = normBio.split(' ').filter((t) => t.length >= 2);
    const emps = db.prepare(`SELECT id, full_name_ar, full_name_en, biotime_code FROM hr_employees`).all();

    const exact = emps.filter(
      (e) => normalizeArabic(e.full_name_ar) === normBio || normalizeArabic(e.full_name_en) === normBio
    );
    if (exact.length === 1 && !exact[0].biotime_code) {
      db.prepare(`UPDATE hr_employees SET biotime_code = ? WHERE id = ?`).run(code, exact[0].id);
      return exact[0].id;
    }

    if (bioTokens.length >= 2) {
      const candidates = emps.filter((e) => {
        if (e.biotime_code) return false;
        const empNorm = normalizeArabic(e.full_name_ar);
        return bioTokens.every((tok) => empNorm.includes(tok));
      });
      if (candidates.length === 1) {
        db.prepare(`UPDATE hr_employees SET biotime_code = ? WHERE id = ?`).run(code, candidates[0].id);
        return candidates[0].id;
      }
    }
  }

  return null;
}

export function recalculateAttendanceForDates(datesSet) {
  // Include previous day for overnight shift check-out pairing
  const expanded = new Set();
  for (const d of datesSet) {
    if (d) {
      expanded.add(d);
      expanded.add(addDays(d, -1));
    }
  }
  const dates = Array.from(expanded).sort();
  if (dates.length === 0) return [];

  const shiftsMap = new Map(db.prepare(`SELECT * FROM shifts`).all().map((s) => [s.id, s]));
  const empById = new Map(db.prepare(`SELECT id, shift_id, biotime_code, full_name_ar FROM hr_employees`).all().map((e) => [e.id, e]));
  const empByBio = new Map();
  for (const e of empById.values()) {
    if (e.biotime_code) empByBio.set(String(e.biotime_code), e);
  }

  const tx = db.transaction(() => {
    const delBioAtt = db.prepare(`DELETE FROM hr_attendance_logs WHERE source = 'biotime' AND work_date = ?`);
    const insAtt = db.prepare(
      `INSERT INTO hr_attendance_logs (
        employee_id, biotime_code, bio_name, terminal_alias, work_date, check_in, check_out,
        status, late_minutes, overtime_minutes, source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'biotime')`
    );

    // Track punch IDs already consumed as next-morning check-out for an overnight shift
    const consumedPunchIds = new Set();

    for (const workDate of dates) {
      const dayPunches = db
        .prepare(`SELECT * FROM biotime_punches WHERE work_date = ? ORDER BY punch_time ASC`)
        .all(workDate);

      if (dayPunches.length === 0) continue;

      delBioAtt.run(workDate);

      const nextDate = addDays(workDate, 1);
      const nextMorningPunches = db
        .prepare(`SELECT * FROM biotime_punches WHERE work_date = ? AND substr(punch_time, 12, 5) < '11:30' ORDER BY punch_time ASC`)
        .all(nextDate);

      const groups = new Map();
      for (const p of dayPunches) {
        if (consumedPunchIds.has(p.biotime_id)) continue;
        const key = String(p.biotime_code);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(p);
      }

      for (const [code, list] of groups.entries()) {
        const first = list[0];
        const emp = empByBio.get(code) || (first.employee_id ? empById.get(first.employee_id) : null);
        const shift = emp ? shiftsMap.get(emp.shift_id) : null;

        let checkIn;
        let checkOut;
        let inPunch = first;

        if (shift && isOvernightShift(shift)) {
          // For overnight shifts (e.g. 20:00–08:00), punches < 11:30 belong to the previous night's check-out.
          const eveningPunches = list.filter((p) => String(p.punch_time).slice(11, 16) >= '11:30');
          if (eveningPunches.length === 0) {
            // Only an early-morning check-out punch from yesterday exists on this date; skip creating a flipped row.
            continue;
          }
          inPunch = eveningPunches[0];
          checkIn = String(inPunch.punch_time).slice(11, 16) || '00:00';
          checkOut = '--:--';

          const morningMatches = nextMorningPunches.filter((np) => String(np.biotime_code) === code);
          if (morningMatches.length > 0) {
            const outPunch = morningMatches[morningMatches.length - 1];
            checkOut = String(outPunch.punch_time).slice(11, 16);
            for (const mp of morningMatches) consumedPunchIds.add(mp.biotime_id);
          } else if (eveningPunches.length > 1) {
            // Multiple evening punches before midnight (e.g. left early the same evening)
            const lastEvening = eveningPunches[eveningPunches.length - 1];
            const lastHm = String(lastEvening.punch_time).slice(11, 16);
            if (lastHm !== checkIn) checkOut = lastHm;
          }
        } else {
          const last = list[list.length - 1];
          checkIn = String(first.punch_time).slice(11, 16) || '00:00';
          checkOut = list.length > 1 ? String(last.punch_time).slice(11, 16) : '--:--';
        }

        const { late_minutes, overtime_minutes } = calculateAttendanceMetrics(checkIn, checkOut, shift);
        const status = late_minutes > 0 ? 'late' : 'present';

        insAtt.run(
          emp ? emp.id : null,
          code,
          inPunch.bio_name || first.bio_name || '',
          inPunch.terminal_alias || first.terminal_alias || '',
          workDate,
          checkIn,
          checkOut,
          status,
          late_minutes,
          overtime_minutes
        );
      }
    }
  });

  tx();

  const months = new Set(dates.map((d) => d.slice(0, 7)));
  for (const m of months) {
    rebuildDraftPayrollRun(m);
  }

  return dates;
}

export function ingestTransactions(transactions = []) {
  if (!Array.isArray(transactions) || transactions.length === 0) {
    return { inserted: 0, skipped: 0, recalculated_dates: [] };
  }

  const existingBio = db.prepare(`SELECT COUNT(*) AS c FROM biotime_punches`).get().c;
  if (existingBio === 0) {
    db.prepare(`DELETE FROM hr_attendance_logs WHERE source = 'manual' AND work_date = '2026-12-15'`).run();
  }

  const insPunch = db.prepare(
    `INSERT OR IGNORE INTO biotime_punches (
      biotime_id, biotime_code, bio_name, employee_id, punch_time, work_date, punch_state, terminal_alias, synced_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  let inserted = 0;
  let skipped = 0;
  const affectedDates = new Set();
  const syncedAt = nowRiyadhStamp();

  const tx = db.transaction(() => {
    for (const t of transactions) {
      const bioId = Number(t.id);
      const code = String(t.emp_code || '').trim();
      const bioName = String(t.bio_name || t.employee_name || '').trim();
      const punchTime = String(t.punch_time || '').replace('T', ' ').slice(0, 19);
      const workDate = punchTime.slice(0, 10);
      if (!bioId || !code || !workDate) {
        skipped++;
        continue;
      }

      const employeeId = matchEmployeeId(code, bioName);
      const res = insPunch.run(
        bioId,
        code,
        bioName,
        employeeId,
        punchTime,
        workDate,
        String(t.punch_state ?? ''),
        String(t.terminal_alias || t.area_alias || ''),
        syncedAt
      );

      if (res.changes > 0) {
        inserted++;
        affectedDates.add(workDate);
      } else {
        skipped++;
      }
    }
  });

  tx();

  const recalculated_dates = recalculateAttendanceForDates(affectedDates);
  return { inserted, skipped, recalculated_dates };
}

export function relinkEmployeeBioTime(employeeId, biotimeCode) {
  const code = String(biotimeCode || '').trim();
  const emp = db.prepare(`SELECT * FROM hr_employees WHERE id = ?`).get(Number(employeeId));
  if (!emp) return null;

  const affectedDates = new Set();

  const tx = db.transaction(() => {
    if (code) {
      db.prepare(`UPDATE hr_employees SET biotime_code = NULL WHERE biotime_code = ? AND id != ?`).run(code, emp.id);
    }
    db.prepare(`UPDATE hr_employees SET biotime_code = ? WHERE id = ?`).run(code || null, emp.id);

    if (emp.biotime_code && emp.biotime_code !== code) {
      const oldDates = db.prepare(`SELECT DISTINCT work_date FROM biotime_punches WHERE biotime_code = ?`).all(emp.biotime_code);
      oldDates.forEach((r) => affectedDates.add(r.work_date));
      db.prepare(`UPDATE biotime_punches SET employee_id = NULL WHERE biotime_code = ?`).run(emp.biotime_code);
    }

    if (code) {
      db.prepare(`UPDATE biotime_punches SET employee_id = ? WHERE biotime_code = ?`).run(emp.id, code);
      const newDates = db.prepare(`SELECT DISTINCT work_date FROM biotime_punches WHERE biotime_code = ?`).all(code);
      newDates.forEach((r) => affectedDates.add(r.work_date));
    }
  });

  tx();
  recalculateAttendanceForDates(affectedDates);
  return emp;
}

async function fetchBioTimeToken() {
  const res = await fetch(`${BIOTIME_URL}/jwt-api-token-auth/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: BIOTIME_USERNAME, password: BIOTIME_PASSWORD }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`BioTime auth HTTP ${res.status}`);
  const data = await res.json();
  if (!data.token) throw new Error('No JWT token returned by BioTime');
  return data.token;
}

let syncInFlight = false;
let lastMetaPersistMs = 0;

export async function syncFromBioTime({ backfillDays = 0, actorAr = 'النظام (BioTime)', actorEn = 'System (BioTime)' } = {}) {
  if (!BIOTIME_USERNAME || !BIOTIME_PASSWORD) {
    return { ok: false, error: 'BIOTIME_USERNAME / BIOTIME_PASSWORD not configured' };
  }
  if (syncInFlight) {
    return { ok: true, skipped_in_flight: true };
  }

  syncInFlight = true;
  try {
    const token = await fetchBioTimeToken();

    let startTime;
    const savedWatermark = getMeta('biotime_watermark', null);

    if (backfillDays > 0 || !savedWatermark) {
      const days = backfillDays > 0 ? backfillDays : 7;
      const d = new Date(Date.now() + 3 * 3600 * 1000 - days * 86400 * 1000);
      startTime = d.toISOString().replace('T', ' ').slice(0, 19);
    } else {
      const parsed = new Date(savedWatermark.replace(' ', 'T') + 'Z');
      const overlap = new Date(parsed.getTime() - 5 * 60 * 1000);
      startTime = overlap.toISOString().replace('T', ' ').slice(0, 19);
    }

    const allTx = [];
    let nextUrl = `${BIOTIME_URL}/iclock/api/transactions/?start_time=${encodeURIComponent(startTime)}&page_size=500`;
    let guard = 0;

    while (nextUrl && guard < 20) {
      guard++;
      const res = await fetch(nextUrl, {
        headers: { Authorization: `JWT ${token}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw new Error(`BioTime fetch HTTP ${res.status}`);
      const json = await res.json();
      const pageItems = json.data || json.results || [];
      allTx.push(...pageItems);
      nextUrl = json.next || null;
    }

    const result = ingestTransactions(allTx);
    const nowStamp = nowRiyadhStamp();
    runtimeBioTime.lastSync = nowStamp;
    runtimeBioTime.lastError = '';

    // Avoid churning SQLite WAL on 0-punch polls: persist watermark on new punches or every 15 min
    const nowMs = Date.now();
    if (result.inserted > 0 || nowMs - lastMetaPersistMs > 15 * 60 * 1000) {
      const riyadhFull = new Date(Date.now() + 3 * 3600 * 1000).toISOString().replace('T', ' ').slice(0, 19);
      setMeta('biotime_watermark', riyadhFull);
      setMeta('biotime_last_sync', nowStamp);
      setMeta('biotime_last_error', '');
      lastMetaPersistMs = nowMs;
    }

    if (result.inserted > 0) {
      appendAudit(
        actorAr,
        actorEn,
        'hr_attendance',
        'BIOTIME_SYNC',
        `مزامنة ${result.inserted} بصمة جديدة من BioTime (${result.recalculated_dates.length} أيام)`,
        `Synced ${result.inserted} new BioTime punches (${result.recalculated_dates.length} days)`
      );
      console.log(`[BioTime] Synced: fetched=${allTx.length}, inserted=${result.inserted}, skipped=${result.skipped}`);
    }

    return { ok: true, fetched: allTx.length, ...result, last_sync: nowStamp };
  } catch (err) {
    console.error(`[BioTime] Sync error: ${err.message}`);
    runtimeBioTime.lastError = err.message;
    setMeta('biotime_last_error', err.message);
    return { ok: false, error: err.message };
  } finally {
    syncInFlight = false;
  }
}

let bootTimer = null;
let pollTimer = null;

export function startBioTimeScheduler() {
  if (!BIOTIME_USERNAME || !BIOTIME_PASSWORD) {
    console.log('[BioTime] Credentials not set in .env — auto-sync disabled');
    return;
  }
  console.log(`[BioTime] Auto-sync enabled (every 2 minutes) from ${BIOTIME_URL}`);
  bootTimer = setTimeout(() => {
    syncFromBioTime().catch(() => {});
  }, 1500);
  pollTimer = setInterval(() => {
    syncFromBioTime().catch(() => {});
  }, 2 * 60 * 1000);
}

export function stopBioTimeScheduler() {
  if (bootTimer) clearTimeout(bootTimer);
  if (pollTimer) clearInterval(pollTimer);
}

// ---------------------------------------------------------------------------
// BioTime 8.5 Personnel Management (http://192.168.1.41:8081)
// ---------------------------------------------------------------------------
let cachedBioToken = '';
let cachedBioTokenExp = 0;

async function getCachedBioToken(forceRefresh = false) {
  if (!forceRefresh && cachedBioToken && Date.now() < cachedBioTokenExp) {
    return cachedBioToken;
  }
  cachedBioToken = await fetchBioTimeToken();
  cachedBioTokenExp = Date.now() + 10 * 60 * 1000;
  return cachedBioToken;
}

async function biotimeRequest(endpoint, options = {}, retried = false) {
  if (!BIOTIME_USERNAME || !BIOTIME_PASSWORD) {
    throw new Error('BIOTIME_USERNAME / BIOTIME_PASSWORD not configured');
  }
  const token = await getCachedBioToken(retried);
  const res = await fetch(`${BIOTIME_URL}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `JWT ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    signal: AbortSignal.timeout(15000),
  });
  if (res.status === 401 && !retried) {
    return biotimeRequest(endpoint, options, true);
  }
  if (res.status === 204) return { ok: true };
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = json.detail || json.msg || (typeof json === 'object' ? JSON.stringify(json) : '') || `HTTP ${res.status}`;
    throw new Error(`BioTime API error (${res.status}): ${detail}`);
  }
  return json;
}

export async function listBioTimeEmployees() {
  const token = await getCachedBioToken();
  const headers = { Authorization: `JWT ${token}`, 'Content-Type': 'application/json' };

  const all = [];
  let nextUrl = `${BIOTIME_URL}/personnel/api/employees/?page_size=200`;
  let guard = 0;
  while (nextUrl && guard < 15) {
    guard++;
    const res = await fetch(nextUrl, { headers, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`BioTime employees HTTP ${res.status}`);
    const json = await res.json();
    all.push(...(json.data || json.results || []));
    nextUrl = json.next || null;
  }

  const areasRes = await fetch(`${BIOTIME_URL}/personnel/api/areas/?page_size=50`, { headers, signal: AbortSignal.timeout(10000) });
  const areasJson = areasRes.ok ? await areasRes.json() : { data: [] };

  const deptsRes = await fetch(`${BIOTIME_URL}/personnel/api/departments/?page_size=50`, { headers, signal: AbortSignal.timeout(10000) });
  const deptsJson = deptsRes.ok ? await deptsRes.json() : { data: [] };

  return {
    employees: all.map((e) => ({
      id: e.id,
      emp_code: String(e.emp_code || ''),
      first_name: e.first_name || '',
      last_name: e.last_name || '',
      nickname: e.nickname || '',
      mobile: e.mobile || '',
      card_no: e.card_no || '',
      department: e.department?.id || e.department || 1,
      areas: Array.isArray(e.area) ? e.area.map((a) => ({ id: a.id, area_name: a.area_name })) : [],
      fingerprint: e.fingerprint || '-',
      face: e.face || '-',
      palm: e.palm || '-',
    })),
    areas: (areasJson.data || areasJson.results || []).map((a) => ({ id: a.id, area_code: a.area_code, area_name: a.area_name })),
    departments: (deptsJson.data || deptsJson.results || []).map((d) => ({ id: d.id, dept_code: d.dept_code, dept_name: d.dept_name })),
  };
}

export async function createBioTimeEmployee(payload) {
  const emp_code = String(payload.emp_code || '').trim();
  const first_name = String(payload.first_name || '').trim();
  if (!emp_code || !first_name) throw new Error('emp_code and first_name are required');

  const body = {
    emp_code,
    first_name,
    last_name: String(payload.last_name || '').trim() || null,
    nickname: String(payload.nickname || '').trim() || null,
    mobile: String(payload.mobile || '').trim() || null,
    card_no: String(payload.card_no || '').trim() || null,
    department: Number(payload.department) || 1,
    area: Array.isArray(payload.area) && payload.area.length ? payload.area.map(Number) : [2],
  };
  return biotimeRequest('/personnel/api/employees/', { method: 'POST', body: JSON.stringify(body) });
}

export async function updateBioTimeEmployee(bioId, payload) {
  const id = Number(bioId);
  if (!id) throw new Error('Invalid BioTime employee id');
  const body = {};
  if (payload.emp_code !== undefined) body.emp_code = String(payload.emp_code).trim();
  if (payload.first_name !== undefined) body.first_name = String(payload.first_name).trim();
  if (payload.last_name !== undefined) body.last_name = String(payload.last_name || '').trim() || null;
  if (payload.nickname !== undefined) body.nickname = String(payload.nickname || '').trim() || null;
  if (payload.mobile !== undefined) body.mobile = String(payload.mobile || '').trim() || null;
  if (payload.card_no !== undefined) body.card_no = String(payload.card_no || '').trim() || null;
  if (payload.department !== undefined) body.department = Number(payload.department) || 1;
  if (Array.isArray(payload.area)) body.area = payload.area.map(Number);

  return biotimeRequest(`/personnel/api/employees/${id}/`, { method: 'PATCH', body: JSON.stringify(body) });
}

export async function deleteBioTimeEmployee(bioId) {
  const id = Number(bioId);
  if (!id) throw new Error('Invalid BioTime employee id');
  return biotimeRequest(`/personnel/api/employees/${id}/`, { method: 'DELETE' });
}
