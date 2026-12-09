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

export async function saveRow(table, row) {
  const payload = { ...row, id: row.id || crypto.randomUUID() };
  if (!supabase || (typeof navigator !== "undefined" && navigator.onLine === false)) {
    await enqueue({ id: payload.id, table, op: "upsert", row: payload });
    toast("נשמר במכשיר. יסונכרן כשיהיה רשת");
    return payload;
  }
  const { error } = await supabase.from(table).upsert(payload);
  if (error) {
    await enqueue({ id: payload.id, table, op: "upsert", row: payload });
    toast(error.message || "השמירה נכשלה ונשמרה בתור");
    return payload;
  }
  return payload;
}

export async function removeRow(table, row) {
  if (!supabase || navigator.onLine === false) {
    await enqueue({ id: `del-${row.id}`, table, op: "delete", row });
    return;
  }
  const { error } = await supabase.from(table).delete().eq("id", row.id);
  if (error) throw error;
}

export function validUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
