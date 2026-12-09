import thailand from "../data/thailand.json";
import { supabase } from "./supabase.js";

function fromBundle() {
  const bookings = thailand.stops
    .filter((stop) => stop.state === "booked" && stop.line)
    .map((stop) => ({
      id: stop.id,
      type: stop.slug === "out" || stop.slug === "home" ? "flight" : "lodging",
      status: "booked",
      title: stop.line,
      link: null,
      price: null,
      currency: null,
      notes: stop.who || null,
    }));
  const places = thailand.stops
    .filter((stop) => stop.lat != null && stop.lng != null)
    .map((stop) => ({
      id: stop.id,
      name: stop.name,
      kind: "stop",
      link: null,
      notes: stop.line || null,
      lat: stop.lat,
      lng: stop.lng,
    }));
  return { ...thailand, bookings, places, documents: [], source: "bundle" };
}

function hotelFromRow(row) {
  return {
    id: row.id,
    name: row.name,
    total: row.total_thb,
    nights: row.nights,
    perNight: row.per_night_thb,
    rating: row.rating,
    beds: row.beds,
    bedsNote: row.beds_note,
    freeCancellation: row.free_cancellation,
    until: row.free_cancellation_until,
    taxes: row.taxes_note,
    area: row.area,
    lat: row.lat,
    lng: row.lng,
    image: row.image_url,
    maps: row.maps_url,
    nav: row.nav_url,
    book: row.booking_url,
  };
}

export function localTrip() {
  return fromBundle();
}

const CACHE = "dt-last-trip";

function remember(trip) {
  try { localStorage.setItem(CACHE, JSON.stringify(trip)); } catch { /* private mode */ }
  return trip;
}

function remembered() {
  try {
    const raw = localStorage.getItem(CACHE);
    if (!raw) return null;
    return { ...JSON.parse(raw), source: "cache" };
  } catch {
    return null;
  }
}

export async function loadTrip(session) {
  const fallback = remembered() || fromBundle();
  if (typeof navigator !== "undefined" && navigator.onLine === false) return fallback;
  if (!session || !supabase) return fromBundle();
  const { data: trips, error } = await supabase.from("trips").select("*").order("start_date", { ascending: true }).limit(1);
  if (error || !trips?.length) return remembered() || fromBundle();
  const trip = trips[0];
  const [stopsRes, actsRes, booksRes, lodgeRes, placesRes, docsRes] = await Promise.all([
    supabase.from("stops").select("*").eq("trip_id", trip.id).order("position"),
    supabase.from("activities").select("*").eq("trip_id", trip.id).order("position"),
    supabase.from("bookings").select("*").eq("trip_id", trip.id).order("position"),
    supabase.from("lodging_options").select("id,stop_id,name,total_thb,nights,per_night_thb,rating,beds,beds_note,free_cancellation,free_cancellation_until,taxes_note,area,lat,lng,image_url,maps_url,nav_url,booking_url,source,position").eq("trip_id", trip.id).eq("source", "enriched").order("position"),
    supabase.from("places").select("*").eq("trip_id", trip.id).order("position"),
    supabase.from("documents").select("id,kind,title,link,notes").eq("trip_id", trip.id),
  ]);
  if (stopsRes.error) return remembered() || fromBundle();
  const stops = (stopsRes.data || []).map((stop) => ({
    id: stop.id,
    slug: stop.slug,
    name: stop.name,
    place: stop.place,
    arriveOn: stop.arrive_on,
    departOn: stop.depart_on,
    nights: stop.nights,
    lat: stop.lat,
    lng: stop.lng,
    state: stop.state,
    who: stop.who,
    line: stop.line,
    notes: stop.notes,
    seenOn: null,
    lodgingCount: 0,
    plan: [],
  }));
  const byId = Object.fromEntries(stops.map((stop) => [stop.id, stop]));
  const lodging = {};
  for (const row of lodgeRes.data || []) {
    const stop = byId[row.stop_id];
    if (!stop) continue;
    lodging[stop.slug] = lodging[stop.slug] || [];
    lodging[stop.slug].push(hotelFromRow(row));
  }
  for (const stop of stops) stop.lodgingCount = (lodging[stop.slug] || []).length;
  const daysMap = new Map();
  for (const row of actsRes.data || []) {
    const key = row.day || "undated";
    if (!daysMap.has(key)) daysMap.set(key, { date: row.day, stop: byId[row.stop_id]?.slug || "", items: [] });
    daysMap.get(key).items.push({ id: row.id, time: row.start_time, kind: row.kind, text: row.title, lat: row.lat, lng: row.lng, position: row.position, link: row.link });
  }
  const days = [...daysMap.values()].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  for (const day of days) day.items.sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || String(a.time || "").localeCompare(String(b.time || "")));
  return remember({
    id: trip.id,
    title: trip.title,
    destination: trip.destination,
    start: trip.start_date,
    end: trip.end_date,
    members: fallback.members,
    stops,
    lodging,
    days,
    money: fallback.money,
    visa: fallback.visa,
    nye: fallback.nye,
    tasks: fallback.tasks,
    bookings: (booksRes.data || []).map((row) => ({
      id: row.id, type: row.type, status: row.status, title: row.title, link: row.link, price: row.price, currency: row.currency, notes: row.notes,
    })),
    places: (placesRes.data || []).map((row) => ({
      id: row.id, name: row.name, kind: row.kind, link: row.link, notes: row.notes, lat: row.lat, lng: row.lng,
    })),
    documents: (docsRes.data || []).map((row) => ({
      id: row.id, kind: row.kind, title: row.title, link: row.link, notes: row.notes, file_path: row.file_path,
    })),
    ownerId: trip.owner_id,
    memberIds: trip.member_ids || [],
    viewerIds: trip.viewer_ids || [],
    prices: await optionalList(supabase, "local_prices", trip.id),
    scams: await optionalList(supabase, "scam_warnings", trip.id),
    israeli: await optionalList(supabase, "israeli_services", trip.id),
    advisories: await optionalList(supabase, "travel_advisories", trip.id),
    settlements: await optionalList(supabase, "settlements", trip.id),
    checklists: await optionalList(supabase, "checklists", trip.id),
    comments: await optionalList(supabase, "comments", trip.id),
    journal: await optionalList(supabase, "journal_entries", trip.id),
    reminders: await optionalList(supabase, "reminders", trip.id),
    rooms: await optionalList(supabase, "booking_rooms", trip.id),
    expenses: await optionalList(supabase, "expenses", trip.id),
    splits: await optionalList(supabase, "expense_splits", trip.id),
    checklistItems: await optionalList(supabase, "checklist_items", trip.id),
    shares: await optionalList(supabase, "trip_shares", trip.id),
    source: "db",
  });
}

async function optionalList(client, table, tripId) {
  const { data, error } = await client.from(table).select("*").eq("trip_id", tripId);
  if (error) return [];
  return data || [];
}
