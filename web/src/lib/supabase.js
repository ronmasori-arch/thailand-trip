import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && key ? createClient(url, key) : null;

export async function ensureProfile(session) {
  if (!supabase || !session?.user) return { error: null };
  const { data, error } = await supabase.from("profiles").select("id").eq("id", session.user.id).maybeSingle();
  if (error) return { error };
  if (data) return { error: null };
  return supabase.from("profiles").insert({
    id: session.user.id,
    email: session.user.email,
    display_name: session.user.email,
    locale: "he",
    home_country: "IL",
  });
}
