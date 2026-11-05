import type { TranslationKey } from "../shared/i18n";

export function loginErrorKey(error: unknown, online = true): TranslationKey {
  if (!online) return "authOffline";
  const e = error as { code?: string; status?: number; name?: string } | null;
  if (e?.code === "invalid_credentials") return "authBadCredentials";
  if (e?.code === "email_not_confirmed") return "authEmailPending";
  if (e?.status === 429) return "authRateLimit";
  if (e?.status && e.status >= 500) return "authServiceDown";
  if (e?.name === "AuthRetryableFetchError" || error instanceof TypeError)
    return "authConnection";
  return "authError";
}

export async function checkApiHealth(base?: string): Promise<TranslationKey> {
  if (!base) return "authHealthMissing";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${base.replace(/\/$/, "")}/health`, {
      signal: controller.signal,
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok) return "authHealthDown";
    const body = await response.json();
    return body?.status === "ok" ? "authHealthOk" : "authHealthDown";
  } catch {
    return "authHealthDown";
  } finally {
    clearTimeout(timer);
  }
}
