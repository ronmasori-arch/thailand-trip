// Public read-only itinerary. No documents, prices, or passport data.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function hex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const body = await req.json().catch(() => ({}));
  const token = String(body.token || "");
  if (!token) return json({ error: "missing" }, 400);
  const tokenHash = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: share } = await admin.from("trip_shares").select("trip_id, expires_at, revoked_at").eq("token_hash", tokenHash).maybeSingle();
  if (!share || share.revoked_at) return json({ error: "not-found" }, 404);
  if (share.expires_at && new Date(share.expires_at).getTime() < Date.now()) return json({ error: "not-found" }, 404);
  const [stops, activities] = await Promise.all([
    admin.from("stops").select("name, slug, arrive_on, depart_on, position").eq("trip_id", share.trip_id).order("position"),
    admin.from("activities").select("day, start_time, title, kind, position").eq("trip_id", share.trip_id).order("day"),
  ]);
  return json({ stops: stops.data || [], activities: activities.data || [] });
});
