// Deploy with the Supabase CLI. Uses the service role only on the server.
// The browser sends the raw token; this function stores and compares the hash.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";

function hex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const auth = req.headers.get("Authorization") || "";
  const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return Response.json({ error: "צריך להתחבר קודם" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const token = String(body.token || "");
  if (!token) return Response.json({ error: "חסר קישור" }, { status: 400 });
  const tokenHash = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: invite } = await admin.from("trip_invites").select("*").eq("token_hash", tokenHash).maybeSingle();
  if (!invite) return Response.json({ error: "הקישור לא נמצא" }, { status: 404 });
  if (invite.accepted_at) return Response.json({ error: "הקישור כבר נוצל" }, { status: 409 });
  if (new Date(invite.expires_at).getTime() < Date.now()) return Response.json({ error: "הקישור פג תוקף" }, { status: 410 });

  const { data: trip } = await admin.from("trips").select("id, member_ids, viewer_ids").eq("id", invite.trip_id).single();
  if (!trip) return Response.json({ error: "הטיול לא נמצא" }, { status: 404 });
  const uid = userData.user.id;
  const members = new Set(trip.member_ids || []);
  const viewers = new Set(trip.viewer_ids || []);
  if (invite.role === "viewer") viewers.add(uid);
  else members.add(uid);
  await admin.from("trips").update({ member_ids: [...members], viewer_ids: [...viewers] }).eq("id", trip.id);
  await admin.from("trip_members").upsert({
    trip_id: trip.id,
    user_id: uid,
    display_name: userData.user.email || "חבר",
    role: invite.role === "viewer" ? "viewer" : "member",
  }, { onConflict: "trip_id,display_name" });
  await admin.from("trip_invites").update({ accepted_by: uid, accepted_at: new Date().toISOString() }).eq("id", invite.id);
  return Response.json({ trip_id: trip.id });
});
