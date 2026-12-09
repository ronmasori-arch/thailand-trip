// Public read-only itinerary. No documents, prices, or passport data.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";

function hex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const body = await req.json().catch(() => ({}));
  const token = String(body.token || "");
  if (!token) return Response.json({ error: "missing" }, { status: 400 });
  const tokenHash = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: share } = await admin.from("trip_shares").select("trip_id, expires_at, revoked_at").eq("token_hash", tokenHash).maybeSingle();
  if (!share || share.revoked_at) return Response.json({ error: "not-found" }, { status: 404 });
  if (share.expires_at && new Date(share.expires_at).getTime() < Date.now()) return Response.json({ error: "not-found" }, { status: 404 });
  const [stops, activities] = await Promise.all([
    admin.from("stops").select("name, slug, arrive_on, depart_on, position").eq("trip_id", share.trip_id).order("position"),
    admin.from("activities").select("day, start_time, title, kind, position").eq("trip_id", share.trip_id).order("day"),
  ]);
  return Response.json({ stops: stops.data || [], activities: activities.data || [] });
});
