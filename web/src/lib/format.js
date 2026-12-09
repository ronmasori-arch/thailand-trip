export function heDate(iso) {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  if (!y || !m || !d) return String(iso);
  return `${Number(d)}/${Number(m)}/${y}`;
}

export function num(value) {
  if (value == null || value === "") return "";
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString("en-US") : String(value);
}

export function addDays(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(from, to) {
  const ms = new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

export function todayIso() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return parts;
}

export function nightsLabel(nights) {
  const n = Number(nights);
  if (!n) return "מעבר";
  if (n === 1) return "לילה אחד";
  return `${n} לילות`;
}

const MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };

export function heLooseDate(value) {
  if (!value) return "";
  const iso = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${Number(iso[3])}/${Number(iso[2])}/${iso[1]}`;
  const named = String(value).match(/^([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})/);
  if (named && MONTHS[named[1].toLowerCase()]) return `${Number(named[2])}/${MONTHS[named[1].toLowerCase()]}/${named[3]}`;
  return String(value);
}

const BEDS = {
  "strict twin": "שתי מיטות יחיד",
  "two rooms": "שני חדרים",
  "separate beds (not all single)": "מיטות נפרדות",
  "Double or Twin (bed type subject to availability)": "זוגי או טווין לפי זמינות",
};

export function bedsHe(value) {
  if (!value) return "";
  return BEDS[value] || value;
}

export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
