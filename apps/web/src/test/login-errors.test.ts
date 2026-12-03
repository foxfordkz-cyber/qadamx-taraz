import { afterEach, expect, it, vi } from "vitest";
import { checkApiHealth, loginErrorKey } from "../app/login-errors";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it.each([
  [{ code: "invalid_credentials" }, true, "authBadCredentials"],
  [new TypeError("private detail"), false, "authOffline"],
  [new TypeError("private detail"), true, "authConnection"],
  [{ name: "AuthRetryableFetchError" }, true, "authConnection"],
  [{ status: 503 }, true, "authServiceDown"],
  [{ status: 429 }, true, "authRateLimit"],
  [{ code: "email_not_confirmed" }, true, "authEmailPending"],
  [new Error("private detail"), true, "authError"],
])("classifies safe login feedback", (error, online, key) => {
  expect(loginErrorKey(error, online)).toBe(key);
});
it("does not treat a successful HTML response as healthy API", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response("<html>login</html>")),
  );
  expect(await checkApiHealth("https://example.test/api/v1")).toBe(
    "authHealthDown",
  );
});
it("checks liveness without sending session credentials", async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ status: "ok" }));
  vi.stubGlobal("fetch", fetcher);
  expect(await checkApiHealth("https://example.test/api/v1/")).toBe(
    "authHealthOk",
  );
  expect(fetcher).toHaveBeenCalledWith(
    "https://example.test/api/v1/health",
    expect.objectContaining({ credentials: "omit", redirect: "error" }),
  );
});
it("can retry after network failure and handles missing configuration", async () => {
  const fetcher = vi
    .fn()
    .mockRejectedValueOnce(new TypeError())
    .mockResolvedValueOnce(Response.json({ status: "ok" }));
  vi.stubGlobal("fetch", fetcher);
  expect(await checkApiHealth()).toBe("authHealthMissing");
  expect(fetcher).not.toHaveBeenCalled();
  expect(await checkApiHealth("https://example.test/api/v1")).toBe(
    "authHealthDown",
  );
  expect(await checkApiHealth("https://example.test/api/v1")).toBe(
    "authHealthOk",
  );
});
it("bounds a hanging health request and permits a fresh retry", async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn(
    (_url, options) =>
      new Promise((_resolve, reject) => {
        options.signal.addEventListener("abort", () =>
          reject(new DOMException("aborted", "AbortError")),
        );
      }),
  );
  vi.stubGlobal("fetch", fetcher);
  const pending = checkApiHealth("https://example.test/api/v1");
  await vi.advanceTimersByTimeAsync(5000);
  expect(await pending).toBe("authHealthDown");
  expect(fetcher.mock.calls[0][1].signal.aborted).toBe(true);
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ status: "ok" })),
  );
  expect(await checkApiHealth("https://example.test/api/v1")).toBe(
    "authHealthOk",
  );
});
