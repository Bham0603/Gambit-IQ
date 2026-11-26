import { createClient, isSupabaseConfigured } from "./server";
import { User } from "@supabase/supabase-js";

export interface AuthContext {
  user: User | null;
  isAuthenticated: boolean;
  isConfigured: boolean;
}

/**
 * Server-side identity verification using official Supabase getUser()
 */
export async function getServerAuthContext(): Promise<AuthContext> {
  if (!isSupabaseConfigured()) {
    return {
      user: null,
      isAuthenticated: false,
      isConfigured: false,
    };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return {
        user: null,
        isAuthenticated: false,
        isConfigured: true,
      };
    }

    return {
      user,
      isAuthenticated: true,
      isConfigured: true,
    };
  } catch {
    return {
      user: null,
      isAuthenticated: false,
      isConfigured: true,
    };
  }
}
