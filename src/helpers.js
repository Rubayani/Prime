// Pure calculation helpers for GOSI, overtime, and shifts (zero embedded staff data)

export function calculateShiftDurationHours(startTime, endTime) {
  const [sh, sm] = String(startTime || '09:00').split(':').map(Number);
  const [eh, em] = String(endTime || '17:00').split(':').map(Number);
  let diff = eh * 60 + em - (sh * 60 + sm);
  if (diff <= 0) diff += 24 * 60;
  return Math.round((diff / 60) * 10) / 10;
}

export function isOvernightShift(startTime, endTime) {
  const [sh, sm] = String(startTime || '09:00').split(':').map(Number);
  const [eh, em] = String(endTime || '17:00').split(':').map(Number);
  return eh * 60 + em <= sh * 60 + sm;
}

export function calculateAttendanceMetrics(checkIn, checkOut, shift) {
  if (!checkIn || checkIn === '--:--' || !shift) {
    return { late_minutes: 0, overtime_minutes: 0 };
  }
  const toMin = (t) => {
    const [h, m] = String(t).split(':').map(Number);
    return h * 60 + m;
  };
  const sStart = toMin(shift.start_time);
  const sEnd = toMin(shift.end_time);
  const shiftDuration = sEnd > sStart ? sEnd - sStart : sEnd + 1440 - sStart;

  const actualIn = toMin(checkIn);
  let lateDiff = actualIn - sStart;
  if (lateDiff < -720) lateDiff += 1440;
  const grace = Number(shift.grace_minutes || 0);
  const late_minutes = lateDiff > grace ? lateDiff : 0;

  let overtime_minutes = 0;
  if (checkOut && checkOut !== '--:--' && checkOut !== checkIn) {
    let actualOut = toMin(checkOut);
    if (actualOut <= actualIn) actualOut += 1440;
    const worked = actualOut - actualIn;
    if (worked > shiftDuration && worked <= 1200) {
      overtime_minutes = worked - shiftDuration;
    }
  }

  return { late_minutes, overtime_minutes };
}

export function calculateGOSI(basicSalary, nationality) {
  const capped = Math.min(Number(basicSalary || 0), 45000);
  const isSaudi = nationality === 'Saudi';
  return {
    employee: Math.round(capped * (isSaudi ? 0.0975 : 0) * 100) / 100,
    employer: Math.round(capped * (isSaudi ? 0.1175 : 0.02) * 100) / 100,
  };
}

export function calculateOvertimePay(overtimeMinutes, basicSalary) {
  if (!overtimeMinutes || !basicSalary) return 0;
  return Math.round(((overtimeMinutes / 60) * (basicSalary / 240) * 1.5) * 100) / 100;
}
