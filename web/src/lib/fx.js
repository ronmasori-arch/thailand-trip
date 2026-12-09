const KEY = "dt-fx";

function readCache() {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}

export async function rate(base, quote) {
  const day = new Date().toISOString().slice(0, 10);
  const cache = readCache();
  const hit = cache[`${base}-${quote}`];
  if (hit && hit.date === day) return hit;
  let value = null;
  let source = "frankfurter";
  try {
    const res = await fetch(`https://api.frankfurter.dev/v2/rate/${encodeURIComponent(base)}/${encodeURIComponent(quote)}`);
    if (res.ok) {
      const body = await res.json();
      value = Number(body.rate);
    }
  } catch { /* try the fallback */ }
  if (!Number.isFinite(value)) {
    const res = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`);
    const body = await res.json();
    value = Number(body?.rates?.[quote]);
    source = "er-api";
  }
  if (!Number.isFinite(value)) return hit || null;
  const next = { rate: value, date: day, source };
  cache[`${base}-${quote}`] = next;
  localStorage.setItem(KEY, JSON.stringify(cache));
  return next;
}
