import type { PortfolioState } from "./content";

export interface ContactMessageInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactSubmitResult {
  mode: "supabase" | "unconfigured";
  ok: boolean;
  error?: string;
}

export interface SupabaseAuthSession {
  access_token: string;
  user: {
    id: string;
    email?: string;
  };
}

function getSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  if (!url || !anonKey) return null;
  return { url: url.replace(/\/+$/, ""), anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export async function submitContactMessage(
  payload: ContactMessageInput
): Promise<ContactSubmitResult> {
  const config = getSupabaseConfig();
  if (!config) {
    return { mode: "unconfigured", ok: false };
  }

  try {
    const res = await fetch(`${config.url}/rest/v1/contact_messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim(),
        subject: payload.subject.trim() || "Portfolio inquiry",
        message: payload.message.trim(),
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return {
        mode: "supabase",
        ok: false,
        error: text || `Supabase returned status ${res.status}`,
      };
    }

    return { mode: "supabase", ok: true };
  } catch (err) {
    return {
      mode: "supabase",
      ok: false,
      error: err instanceof Error ? err.message : "Network error contacting Supabase",
    };
  }
}

export async function signInSupabaseAdmin(
  email: string,
  password: string
): Promise<{ session?: SupabaseAuthSession; error?: string }> {
  const config = getSupabaseConfig();
  if (!config) return { error: "Supabase is not configured in .env." };

  try {
    const res = await fetch(`${config.url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: config.anonKey,
      },
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const data = await res.json();
    if (!res.ok || !data.access_token) {
      return { error: data.error_description || data.msg || "Authentication failed" };
    }
    return {
      session: {
        access_token: data.access_token,
        user: data.user,
      },
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Network error signing in",
    };
  }
}

export async function fetchPortfolioFromSupabase(): Promise<PortfolioState | null> {
  const config = getSupabaseConfig();
  if (!config) return null;

  try {
    const res = await fetch(
      `${config.url}/rest/v1/portfolio_state?id=eq.main&select=payload`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as { payload?: PortfolioState }[];
    return rows[0]?.payload ?? null;
  } catch {
    return null;
  }
}

export async function savePortfolioToSupabase(
  payload: PortfolioState,
  accessToken: string
): Promise<{ ok: boolean; error?: string }> {
  const config = getSupabaseConfig();
  if (!config) return { ok: false, error: "Supabase not configured" };

  try {
    const res = await fetch(`${config.url}/rest/v1/portfolio_state`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: config.anonKey,
        Authorization: `Bearer ${accessToken}`,
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        id: "main",
        payload,
        updated_at: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, error: txt || `Status ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save to Supabase",
    };
  }
}
