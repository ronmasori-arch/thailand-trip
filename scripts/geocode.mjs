/**
 * One-off Nominatim backfill. Max 1 request/second. Does not touch the database.
 * Writes supabase/backfill/0001_geocode.sql
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const NS = "6ba7b811-9dad-11d1-80b4-00c04fd430c8";
const cachePath = resolve(root, "scripts/geocode-cache.json");
const outPath = resolve(root, "supabase/backfill/0001_geocode.sql");
const UA = "DailyTraveling/1.0 (personal trip planner; https://github.com/ronmasori-arch/thailand-trip)";

function uuidv5(name) {
  const ns = Buffer.from(NS.replace(/-/g, ""), "hex");
  const hash = createHash("sha1").update(ns).update(name, "utf8").digest();
  const bytes = Buffer.from(hash.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const h = bytes.toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
function q(v) {
  return `'${String(v).replace(/'/g, "''")}'`;
}

const STOP_EN = {
  out: "Ben Gurion Airport",
  bkk1: "Bangkok",
  cnx: "Chiang Mai",
  pai: "Pai Thailand",
  pty: "Pattaya",
  nest: "Suvarnabhumi Airport",
  phuket: "Phuket",
  phiphi: "Phi Phi Islands",
  aonang: "Ao Nang Krabi",
  bantai: "Baan Tai Koh Phangan",
  tao: "Koh Tao",
  haadrin: "Haad Rin Koh Phangan",
  samui: "Chaweng Koh Samui",
  bkk2: "Sukhumvit Bangkok",
  home: "Ben Gurion Airport",
};

function loadTrip() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(resolve(root, "data.js"), "utf8"), ctx);
  return ctx.window.TRIP;
}

const jobs = [];
const trip = loadTrip();
const stopName = Object.fromEntries(trip.stops.map((s) => [s.id, s.name]));

for (const stop of trip.stops) {
  if (stop.lat != null) continue;
  jobs.push({ table: "stops", id: uuidv5(`stop:${stop.id}`), query: `${STOP_EN[stop.id] || stop.name}, Thailand` });
}

trip.days.forEach((day) => {
  (day.items || []).forEach((item, position) => {
    const id = uuidv5(`activity:${day.date}:${position}`);
    const latin = String(item.text || "").match(/[A-Z][A-Za-z0-9'&.-]{2,}(?:\s+[A-Z][A-Za-z0-9'&.-]{2,}){0,5}/);
    const place = latin ? latin[0] : "";
    const area = STOP_EN[day.stop] || stopName[day.stop] || "Thailand";
    if (!place) {
      jobs.push({ table: "activities", id, query: null });
      return;
    }
    jobs.push({ table: "activities", id, query: `${place}, ${area}` });
  });
});

(trip.nye || []).forEach((item) => {
  jobs.push({ table: "places", id: uuidv5(`place:nye:${item.name}`), query: `${item.name}, Bangkok, Thailand` });
});

const lodging = JSON.parse(readFileSync(resolve(root, "lodging.js"), "utf8").replace(/^window\.LODGING=/, "").replace(/;?\s*$/, ""));
for (const stop of lodging.stops) {
  for (const option of stop.options) {
    if (option.lat != null && option.lng != null) continue;
    const area = option.area || STOP_EN[stop.stop_id] || "Thailand";
    jobs.push({ table: "lodging_options", id: uuidv5(`lodging:catalog:${option.id}`), query: `${option.name}, ${area}, Thailand` });
  }
}

const cache = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, "utf8")) : {};

async function lookup(query) {
  if (Object.prototype.hasOwnProperty.call(cache, query)) return cache[query];
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
  if (!res.ok) throw new Error(`nominatim ${res.status} ${query}`);
  const rows = await res.json();
  const hit = rows[0] ? { lat: Number(rows[0].lat), lng: Number(rows[0].lon) } : null;
  cache[query] = hit;
  writeFileSync(cachePath, JSON.stringify(cache));
  await new Promise((r) => setTimeout(r, 1100));
  return hit;
}

const lines = [
  "-- Run after supabase/migrations/0002_p0.sql.",
  "-- Geocoded with Nominatim (© OpenStreetMap contributors), 1 request/second.",
  "-- Only fills rows that still have no coordinates.",
];
let looked = 0;
for (const job of jobs) {
  if (!job.query) {
    lines.push(`update public.${job.table} set geocode_status = 'not_found', geocoded_at = now() where id = ${q(job.id)} and lat is null and geocode_status is null;`);
    continue;
  }
  if (!Object.prototype.hasOwnProperty.call(cache, job.query)) looked += 1;
  const hit = await lookup(job.query);
  if (!hit) {
    const statusCols = job.table === "lodging_options" || job.table === "stops"
      ? ""
      : ", geocode_status = 'not_found', geocoded_at = now()";
    if (!statusCols) continue;
    lines.push(`update public.${job.table} set geocode_status = 'not_found', geocoded_at = now() where id = ${q(job.id)} and lat is null;`);
    continue;
  }
  const extra = job.table === "activities" || job.table === "places"
    ? ", geocode_status = 'ok', geocoded_at = now()"
    : "";
  lines.push(`update public.${job.table} set lat = ${hit.lat}, lng = ${hit.lng}${extra} where id = ${q(job.id)} and lat is null;`);
  if (looked % 25 === 0) console.log("lookups", looked, "of jobs", jobs.length);
}
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, lines.join("\n") + "\n");
console.log(JSON.stringify({ jobs: jobs.length, network: looked, sql: outPath, bytes: lines.join("\n").length }));
