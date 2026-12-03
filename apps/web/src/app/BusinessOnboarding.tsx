import { useEffect, useRef, useState } from "react";
import { useAuth } from "./auth";
import { useRuntime } from "./runtime";
import { readMe } from "../shared/api/bindings";
import { ApiError } from "../shared/api/client";
import type { components } from "../shared/api/generated";
import { useI18n } from "../shared/i18n";
import { Alert, Button, Card, ErrorState, Input } from "../shared/ui";

// Only an opaque retry key is persisted: no name, password, session or financial data.
export function businessIntentKey(user: string, api: string) {
  return `qadam.business-create.v1:${encodeURIComponent(api)}:${user}`;
}
export function BusinessOnboarding({
  onCreated,
}: {
  onCreated: (id: string) => Promise<void>;
}) {
  const auth = useAuth();
  const { api, gateway } = useRuntime();
  const { t } = useI18n();
  const storageKey = businessIntentKey(
    auth.session?.user.id ?? "",
    import.meta.env.VITE_API_BASE_URL ?? "",
  );
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [attemptName, setAttemptName] = useState<string | null>(null);
  const [unknown, setUnknown] = useState(() => {
    try {
      return !!localStorage.getItem(storageKey);
    } catch {
      return false;
    }
  });
  const lock = useRef(false);
  const active = useRef(true);
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      request.current?.abort();
    };
  }, []);
  if (gateway.mode !== "live" || !auth.session) return null;
  async function run(checkOnly: boolean) {
    if (lock.current || !auth.session) return;
    const trimmed = name.trim();
    if (!checkOnly && (!trimmed || Array.from(trimmed).length > 200)) return;
    lock.current = true;
    setPending(true);
    setError(null);
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      let key: string | null;
      try {
        key = localStorage.getItem(storageKey);
        if (!key && !checkOnly) {
          key = crypto.randomUUID();
          localStorage.setItem(storageKey, key);
        }
      } catch {
        throw new ApiError(0, "BUSINESS_INTENT_STORAGE");
      }
      if (!key) return;
      const headers = { "Idempotency-Key": key };
      const options = { headers, signal: controller.signal };
      let business: unknown;
      // A not_observed lookup is not proof of absence. Any explicit retry keeps the same key.
      const receipt = (await api.request(
        "/business-creation-result",
        options,
      )) as { status?: string; business?: unknown };
      if (!active.current) return;
      if (receipt?.status === "completed") business = receipt.business;
      else if (
        receipt?.status === "not_observed" &&
        receipt.business === null
      ) {
        if (checkOnly) {
          setUnknown(true);
          return;
        }
        setAttemptName(trimmed);
        business = await api.request("/businesses", {
          ...options,
          method: "POST",
          body: JSON.stringify({
            name: trimmed,
            category: "other",
          } satisfies components["schemas"]["BusinessCreate"]),
        });
      } else throw new ApiError(0, "INVALID_RESPONSE");
      if (!active.current) return;
      if (!business || (business as { role?: string }).role !== "owner")
        throw new ApiError(0, "INVALID_RESPONSE");
      const membership = readMe({
        id: auth.session.user.id,
        businesses: [business],
      }).businesses[0];
      // Access is unlocked only by a subsequent authenticated /me, never by a local owner flag.
      await onCreated(membership.id);
      localStorage.removeItem(storageKey);
      if (active.current) setUnknown(false);
    } catch (cause) {
      if (active.current) {
        setError(cause);
        setUnknown(true);
        if (cause instanceof ApiError && [400, 422].includes(cause.status))
          setAttemptName(null);
      }
    } finally {
      clearTimeout(timeout);
      lock.current = false;
      if (active.current) setPending(false);
    }
  }
  return (
    <Card>
      <h2>{t("businessCreate")}</h2>
      <p>{t("businessPrivateHint")}</p>
      <form
        className="form-stack"
        aria-busy={pending}
        onSubmit={(event) => {
          event.preventDefault();
          void run(false);
        }}
      >
        <Input
          label={t("businessName")}
          required
          value={name}
          disabled={pending || attemptName !== null}
          onChange={(event) => setName(event.target.value)}
          error={
            Array.from(name.trim()).length > 200
              ? t("businessNameLimit")
              : undefined
          }
        />
        {unknown && <Alert>{t("businessUnknown")}</Alert>}
        {!!error &&
          (error instanceof ApiError &&
          error.code === "BUSINESS_INTENT_STORAGE" ? (
            <Alert tone="error">{t("businessStorage")}</Alert>
          ) : (
            <ErrorState error={error} />
          ))}
        <div className="actions">
          <Button
            type="submit"
            disabled={
              pending || !name.trim() || Array.from(name.trim()).length > 200
            }
          >
            {t(pending ? "saving" : "businessCreate")}
          </Button>
          {unknown && (
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => void run(true)}
            >
              {t("businessCheck")}
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
