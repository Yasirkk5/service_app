import { createClient, SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string | undefined;

if (!url) {
  // eslint-disable-next-line no-console
  console.warn("NEXT_PUBLIC_SUPABASE_URL is not set");
}
if (!anon) {
  // eslint-disable-next-line no-console
  console.warn("NEXT_PUBLIC_SUPABASE_ANON_KEY is not set");
}

// Client-side Supabase (uses anon key)
export const supabase: SupabaseClient = createClient(url || "", anon || "");

// Server-side Supabase using service role for admin tasks
export function createServiceClient(): SupabaseClient {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string | undefined;
  if (!serviceKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set (server)");
  }
  if (!url) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set");
  }
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}
