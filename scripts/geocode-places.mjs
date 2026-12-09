/**
 * Second Nominatim pass: places by name + stop city, plus the two stops
 * that still have no coordinates (out, home). 1 request/second.
 * Does not write to the database.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cachePath = resolve(root, "scripts/geocode-cache.json");
const outPath = resolve(root, "supabase/backfill/0002_places.sql");
const UA = "DailyTraveling/1.0 (personal trip planner; https://github.com/ronmasori-arch/thailand-trip)";

const CITY = { bkk2: "Bangkok", pty: "Pattaya" };
const places = [
  ["58c48cb0-1709-534c-a0f0-337ba4efeda5", "ABar Rooftop", "bkk2"],
  ["ddeb4389-c989-5a5d-a394-92c73c8bce29", "Beyond Altitude", "bkk2"],
  ["68acc960-8542-56c9-ac5f-7c68c6f1e7fb", "Centara, COCOA XO", "bkk2"],
  ["3403e2ca-00f1-571d-9f7a-8053c33b505c", "Centara, Lotus Garden", "bkk2"],
  ["82186825-1e61-5962-9522-7574935510ea", "Centara, Pool Deck", "bkk2"],
  ["f6f84dd5-c63f-5cf0-901e-ee3d637f690c", "Centara, Red Sky", "bkk2"],
  ["b0f4dfa0-2517-5fdf-97b3-e7be031e2da8", "Countdown CentralWorld", "bkk2"],
  ["2d58cc56-b684-56b6-9e3e-035e228c9d5a", "Sky Beach", "bkk2"],
  ["24570472-d8e5-5dfe-8f7d-e667ec7eb5bb", "The Speakeasy", "bkk2"],
  ["c4dd15fe-045a-58d7-8bf4-f6b2e0a080a5", "ICONSIAM", "bkk2"],
  ["0c6319f1-f403-4850-a2b7-1e7a51477585", "3 Mermaids Cafe", "pty"],
  ["34a4ac10-b9d6-4962-8930-c24e9bbcb83f", null, "pty"],
  ["232ae40d-c948-467a-abf8-61c198de146d", "Art in Paradise", "pty"],
  ["4f3e7094-9d46-4372-8ae4-6e6a25af0fc7", "Capybara Coffee", "pty"],
  ["4292ca0d-2d45-425a-bd6e-8290ddb5430d", "Drift Cafe Hilton", "pty"],
  ["060e688a-6809-4dce-a204-36d31da25a1c", "Great and Grand Sweet Destination", "pty"],
  ["043f99eb-65e1-4503-963d-1ddba5d1af50", "PaBoon Cafe", "pty"],
  ["817b5b71-994d-4ea7-9ca7-a4cc57c262b6", "The Oxygen, House of Benedict, Khao Chi Chan", "pty"],
  ["4cb4b678-15f6-48e0-a84e-005e02457297", "The Sky Gallery", "pty"],
  ["a6ab1198-7504-4fb1-8e0b-2db96694bfd7", "Walking Street", "pty"],
  ["57167e2c-24e3-467c-8c74-89839bf84135", "ZAMA Skybar", "pty"],
  ["f2a43fe4-bcec-4246-a4e6-4f983abad50d", null, "pty"],
  ["e8027e2b-711e-4fbf-94f2-467b2f486492", "Khao Kheow", "pty"],
  ["0d563cbb-9f07-410b-b200-72d16feb7520", "גן נונג נוץ׳", "pty"],
  ["f2d15865-5217-4420-8829-b8af0767d5b7", "Koh Sichang", "pty"],
  ["beb9dc76-30f6-4f44-8d26-fd2da7334aa3", "Big Buddha Pattaya", "pty"],
  ["b279e21f-a26d-4a1d-adf7-815b0c3a2204", null, "pty"],
  ["e8dfd6f3-317d-415b-b109-9b4687fda09b", null, "pty"],
  ["ec122dfd-5eb6-4ecc-b0ca-64d451c66aef", "Terminal 21 Pattaya", "pty"],
  ["c33debd6-662c-44a0-aa7b-f1daba600730", "dolphin show Pattaya", "pty"],
  ["47e9c78e-7044-43b2-b181-e77752161da3", null, "pty"],
  ["fa9017a5-0ae1-4a86-a59b-9b594dbec489", null, "pty"],
  ["e79ca905-5746-487a-87ac-a7392b23b496", null, "pty"],
  ["dbc1fbc4-5546-4f2b-8b1a-4c19bf68e88d", null, "pty"],
  ["14323699-ea0e-4b7e-95ce-3d6e078b993d", null, "pty"],
  ["a48c05ec-c4e3-4819-be7f-babf040e8bb5", "Sanctuary of Truth", "pty"],
  ["4bbce30c-1b9c-4f88-b029-cd92fd4f5761", null, "pty"],
  ["97e1c421-769d-4fda-9a29-bad1f912e0c1", "Central Pattaya", "pty"],
  ["27c19ea9-00b1-492e-9b62-e5d70b69baf8", null, "pty"],
  ["79c50f83-c939-4992-9161-1e645cb951f7", "Koh Larn Tien Beach", "pty"],
  ["91a505c0-9dec-4940-8d18-41d6722d468c", null, "pty"],
  ["18582190-b66f-48a2-98d4-082bb2ca5835", "Thepprasit Market", "pty"],
  ["e8a0ad56-68b2-4356-8815-84c6a498ee38", "Jomtien night market", "pty"],
  ["b9dd4e49-9011-4911-9ab6-3415c845fe45", "floating market Pattaya", "pty"],
  ["ce3d9be1-2362-4e09-9ca9-2a172aab058a", "Phra Tamnak", "pty"],
];

function q(v) { return `'${String(v).replace(/'/g, "''")}'`; }

const jobs = [
  { table: "stops", id: "62058879-aa1f-50fa-809c-61452f02f4e9", query: "Ben Gurion Airport, Israel" },
  { table: "stops", id: "1490fdb6-497b-531c-b83f-0bf15ef0d4fc", query: "Ben Gurion Airport, Israel" },
  ...places.map(([id, name, slug]) => ({ table: "places", id, query: name ? `${name}, ${CITY[slug]}, Thailand` : null })),
];

const cache = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, "utf8")) : {};

async function lookup(query) {
  if (Object.prototype.hasOwnProperty.call(cache, query)) return cache[query];
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
  if (!res.ok) throw new Error(`nominatim ${res.status}`);
  const rows = await res.json();
  const hit = rows[0] ? { lat: Number(rows[0].lat), lng: Number(rows[0].lon) } : null;
  cache[query] = hit;
  writeFileSync(cachePath, JSON.stringify(cache));
  await new Promise((r) => setTimeout(r, 1100));
  return hit;
}

const lines = [
  "-- Run after 0002_p0.sql. Places by name + stop city, plus out/home.",
  "-- Nominatim, 1 request/second. © OpenStreetMap contributors.",
];
for (const job of jobs) {
  if (!job.query) {
    lines.push(`update public.places set geocode_status = 'not_found', geocoded_at = now() where id = ${q(job.id)} and lat is null;`);
    continue;
  }
  const hit = await lookup(job.query);
  if (!hit) {
    if (job.table === "places") lines.push(`update public.places set geocode_status = 'not_found', geocoded_at = now() where id = ${q(job.id)} and lat is null;`);
    continue;
  }
  const extra = job.table === "places" ? ", geocode_status = 'ok', geocoded_at = now()" : "";
  lines.push(`update public.${job.table} set lat = ${hit.lat}, lng = ${hit.lng}${extra} where id = ${q(job.id)} and lat is null;`);
}
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, lines.join("\n") + "\n");
console.log(JSON.stringify({ jobs: jobs.length, lines: lines.length, out: outPath }));
