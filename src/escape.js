// XSS HTML escaping & CSV formula-injection neutralization utilities

const HTML_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function esc(val) {
  if (val === null || val === undefined) return '';
  return String(val).replace(/[&<>"']/g, (ch) => HTML_MAP[ch]);
}

// Prevent Excel/Sheets formula injection (=, +, -, @, tab, CR)
export function safeCsvCell(val) {
  let s = String(val ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
  if (/[",]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function debounce(fn, ms = 150) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}
