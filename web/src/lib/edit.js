import { supabase } from "./supabase.js";
import { enqueue } from "./offline.js";

export function canEdit(trip, session) {
  if (!session) return false;
  if (!trip || trip.source !== "db") return true;
  const id = session.user.id;
  return trip.ownerId === id || (trip.memberIds || []).includes(id);
}

export function toast(message, undo) {
  window.dispatchEvent(new CustomEvent("dt-toast", { detail: { message, undo } }));
}

function hebrewError(error) {
  const msg = String(error?.message || "");
  if (/null value in column "title"/i.test(msg)) return "חסר שם, והשמירה לא נקלטה.";
  if (/source_url/i.test(msg)) return "חסר קישור מקור.";
  if (/Could not find the .* column/i.test(msg)) return "השמירה לא תואמת את מבנה הטבלה.";
  if (/row-level security|permission denied/i.test(msg)) return "אין הרשאה לשמור.";
  if (/duplicate key/i.test(msg)) return "הרשומה כבר קיימת.";
  return "השמירה נכשלה.";
}

function isNetwork(error) {
  const msg = String(error?.message || "");
  return !error?.code || /fetch|network|Failed to fetch/i.test(msg);
}

function clean(row) {
  const payload = {};
  for (const [key, value] of Object.entries(row || {})) {
    if (value !== undefined) payload[key] = value;
  }
  return payload;
}

export async function saveRow(table, row, opts = {}) {
  const payload = clean(row);
  if (!opts.update && !opts.noId) payload.id = row.id || crypto.randomUUID();
  if (!supabase || (typeof navigator !== "undefined" && navigator.onLine === false)) {
    await enqueue({ id: payload.id || crypto.randomUUID(), table, op: opts.update ? "update" : "upsert", row: payload });
    toast("נשמר במכשיר. יסונכרן כשיהיה רשת");
    return payload;
  }
  let error;
  if (opts.update) {
    const id = payload.id;
    const rest = { ...payload };
    delete rest.id;
    ({ error } = await supabase.from(table).update(rest).eq("id", id));
  } else {
    ({ error } = await supabase.from(table).upsert(payload));
  }
  if (error) {
    if (isNetwork(error)) {
      await enqueue({ id: payload.id || crypto.randomUUID(), table, op: opts.update ? "update" : "upsert", row: payload });
      toast("אין רשת. נשמר במכשיר.");
    } else toast(hebrewError(error));
    return null;
  }
  return payload;
}

export async function removeRow(table, row) {
  if (!supabase || navigator.onLine === false) {
    await enqueue({ id: `del-${row.id}`, table, op: "delete", row });
    toast("נמחק במכשיר. יסונכרן כשיהיה רשת");
    return true;
  }
  const { error } = await supabase.from(table).delete().eq("id", row.id);
  if (error) {
    toast(hebrewError(error));
    return false;
  }
  return true;
}

export function validUrl(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
