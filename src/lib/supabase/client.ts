import { createBrowserClient } from "@supabase/ssr";
import { Database } from "@/types/database";

const PLACEHOLDER_URL = "https://placeholder-project.supabase.co";
const PLACEHOLDER_KEY = "placeholder-publishable-key";

export const getSupabaseUrl = (): string => {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || PLACEHOLDER_URL;
};

export const getSupabasePublishableKey = (): string => {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    PLACEHOLDER_KEY
  );
};

// Backwards-compatible alias
export const getSupabaseAnonKey = getSupabasePublishableKey;

export const isSupabaseConfigured = (): boolean => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();

  return (
    Boolean(url) &&
    Boolean(key) &&
    url !== PLACEHOLDER_URL &&
    url !== "https://your-project.supabase.co" &&
    key !== PLACEHOLDER_KEY &&
    key !== "sb_publishable_your_key_here" &&
    key !== "your-publishable-key-here" &&
    key !== "your-anon-key-here"
  );
};

export function createClient() {
  return createBrowserClient<Database>(getSupabaseUrl(), getSupabasePublishableKey());
}

// Default client instance for convenient client-side component imports
export const supabase = createClient();
