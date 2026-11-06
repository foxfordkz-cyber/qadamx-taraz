import { webcrypto } from "node:crypto";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  customer,
  defaultFetch,
  deferred,
  errorBody,
  ids,
  json,
  membership,
  renderQa,
  session,
} from "./qa-fixtures";

// Component integration uses production providers/HTTP bindings with synthetic
// responses. These tests do not claim server idempotency or live Supabase.
const business = membership(ids.shopA, "QA Әлия дүкені");
const intentKey = `qadam.business-create.v1:${encodeURIComponent("https://qa.invalid/api/v1")}:${ids.a}`;
const path = (input: Parameters<typeof fetch>[0]) =>
  new URL(String(input)).pathname;
const isPatch = (init?: RequestInit) => init?.method === "PATCH";
const posts = (fetcher: ReturnType<typeof vi.fn<typeof fetch>>) =>
  fetcher.mock.calls.filter(([, init]) => init?.method === "POST");

beforeEach(() => {
  vi.stubGlobal("crypto", webcrypto);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

async function fillBusiness(name = business.name) {
  const input = await screen.findByLabelText("Название магазина", {
    exact: true,
  });
  fireEvent.change(input, { target: { value: name } });
  return screen.getByRole("button", { name: "Создать магазин", exact: true });
}
async function openEditor() {
  await screen.findByRole("heading", { name: "QA Клиент A", exact: true });
  fireEvent.click(
    screen.getByRole("button", { name: "Редактировать клиента", exact: true }),
  );
  return within(
    screen.getByRole("dialog", { name: "Редактировать клиента", exact: true }),
  );
}

describe("owner onboarding — explicit writes and membership confirmation", () => {
  it("does not unlock access from POST alone; /me must independently confirm membership", async () => {
    let stored = false;
    let exposeMembership = false;
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      if (path(input).endsWith("/me"))
        return json({
          id: ids.a,
          businesses: exposeMembership ? [business] : [],
        });
      if (path(input).endsWith("/business-creation-result"))
        return json(
          stored
            ? { status: "completed", business }
            : { status: "not_observed", business: null },
        );
      if (path(input).endsWith("/businesses") && init?.method === "POST") {
        stored = true;
        return json(business, 201);
      }
      return defaultFetch(input, init);
    });
    renderQa({ fetcher });
    const submit = await fillBusiness();
    expect(posts(fetcher)).toHaveLength(0);
    fireEvent.click(submit);
    await screen.findByRole("button", {
      name: "Проверить создание магазина",
      exact: true,
    });
    expect(posts(fetcher)).toHaveLength(1);
    expect(
      screen.queryByLabelText("Торговая точка", { exact: true }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "У вас пока нет торговых точек" }),
    ).toBeVisible();
    exposeMembership = true;
    fireEvent.click(
      screen.getByRole("button", {
        name: "Проверить создание магазина",
        exact: true,
      }),
    );
    await screen.findByRole("heading", { name: "QA Клиент A", exact: true });
    expect(
      screen.getByLabelText("Торговая точка", { exact: true }),
    ).toHaveValue(ids.shopA);
    expect(posts(fetcher)).toHaveLength(1);
    await waitFor(() => expect(localStorage.getItem(intentKey)).toBeNull());
  });

  it("guards duplicate submits; lost POST can recover through GET without posting again", async () => {
    const pending = deferred<Response>();
    let stored = false;
    let exposeMembership = false;
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      if (path(input).endsWith("/me"))
        return json({
          id: ids.a,
          businesses: exposeMembership ? [business] : [],
        });
      if (path(input).endsWith("/business-creation-result"))
        return json(
          stored
            ? { status: "completed", business }
            : { status: "not_observed", business: null },
        );
      if (path(input).endsWith("/businesses") && init?.method === "POST")
        return pending.promise;
      return defaultFetch(input, init);
    });
    renderQa({ fetcher });
    const submit = await fillBusiness();
    fireEvent.click(submit);
    fireEvent.click(submit);
    await waitFor(() => expect(posts(fetcher)).toHaveLength(1));
    expect(
      screen.getByLabelText("Название магазина", { exact: true }),
    ).toBeDisabled();
    const key = localStorage.getItem(intentKey);
    expect(key).toMatch(/^[\da-f-]{36}$/i);
    expect(key).not.toContain(business.name);
    stored = true;
    await act(async () => {
      pending.reject(new TypeError("lost response"));
    });
    const check = await screen.findByRole("button", {
      name: "Проверить создание магазина",
      exact: true,
    });
    expect(
      screen.getByLabelText("Название магазина", { exact: true }),
    ).toHaveValue(business.name);
    expect(posts(fetcher)).toHaveLength(1);
    exposeMembership = true;
    fireEvent.click(check);
    await screen.findByRole("heading", { name: "QA Клиент A", exact: true });
    expect(posts(fetcher)).toHaveLength(1);
    const requests = fetcher.mock.calls.filter(([input]) =>
      path(input).endsWith("/business-creation-result"),
    );
    expect(requests).toHaveLength(2);
    expect(
      requests.map(([, init]) =>
        new Headers(init?.headers).get("Idempotency-Key"),
      ),
    ).toEqual([key, key]);
  });

  it("not_observed never triggers automatic retry; explicit retry retains the same key and payload", async () => {
    let exposeMembership = false;
    let attempts = 0;
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      if (path(input).endsWith("/me"))
        return json({
          id: ids.a,
          businesses: exposeMembership ? [business] : [],
        });
      if (path(input).endsWith("/business-creation-result"))
        return json({ status: "not_observed", business: null });
      if (path(input).endsWith("/businesses") && init?.method === "POST") {
        attempts++;
        if (attempts === 1)
          throw new TypeError("Synthetic loss before receipt");
        exposeMembership = true;
        return json(business, 201);
      }
      return defaultFetch(input, init);
    });
    renderQa({ fetcher });
    fireEvent.click(await fillBusiness());
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Проверить создание магазина",
        exact: true,
      }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Создать магазин", exact: true }),
      ).toBeEnabled(),
    );
    expect(posts(fetcher)).toHaveLength(1);
    fireEvent.click(
      screen.getByRole("button", { name: "Создать магазин", exact: true }),
    );
    await screen.findByRole("heading", { name: "QA Клиент A", exact: true });
    expect(posts(fetcher)).toHaveLength(2);
    const [first, retry] = posts(fetcher).map(([, init]) => ({
      body: init?.body,
      key: new Headers(init?.headers).get("Idempotency-Key"),
    }));
    expect(retry).toEqual(first);
  });

  it("reload preserves only the opaque intent and does not POST or recover without user action", async () => {
    localStorage.setItem(intentKey, ids.request);
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      if (path(input).endsWith("/me"))
        return json({ id: ids.a, businesses: [] });
      if (path(input).endsWith("/business-creation-result"))
        return json({ status: "not_observed", business: null });
      return defaultFetch(input, init);
    });
    renderQa({ fetcher });
    const check = await screen.findByRole("button", {
      name: "Проверить создание магазина",
      exact: true,
    });
    expect(
      screen.getByLabelText("Название магазина", { exact: true }),
    ).toHaveValue("");
    expect(fetcher.mock.calls.map(([input]) => path(input))).toEqual([
      "/api/v1/me",
    ]);
    fireEvent.click(check);
    await waitFor(() => expect(check).toBeEnabled());
    expect(posts(fetcher)).toHaveLength(0);
    expect(localStorage.getItem(intentKey)).toBe(ids.request);
  });

  it("late A response after A→B→A cannot unlock the newer session or erase its intent", async () => {
    const pending = deferred<Response>();
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      if (path(input).endsWith("/me"))
        return json({
          id: new Headers(init?.headers).get("Authorization")?.includes(ids.b)
            ? ids.b
            : ids.a,
          businesses: [],
        });
      if (path(input).endsWith("/business-creation-result"))
        return json({ status: "not_observed", business: null });
      if (init?.method === "POST") return pending.promise;
      return defaultFetch(input, init);
    });
    const qa = renderQa({ fetcher });
    fireEvent.click(await fillBusiness());
    await waitFor(() => expect(posts(fetcher)).toHaveLength(1));
    const marker = localStorage.getItem(intentKey);
    await act(async () => {
      qa.mock.emit(session(ids.b));
    });
    expect(
      await screen.findByLabelText("Название магазина", { exact: true }),
    ).toHaveValue("");
    await act(async () => {
      qa.mock.emit(session(ids.a, "qa-new-generation"));
    });
    await screen.findByRole("button", {
      name: "Проверить создание магазина",
      exact: true,
    });
    const meCalls = fetcher.mock.calls.filter(([input]) =>
      path(input).endsWith("/me"),
    ).length;
    await act(async () => {
      pending.resolve(json(business, 201));
    });
    expect(
      screen.getByRole("heading", { name: "У вас пока нет торговых точек" }),
    ).toBeVisible();
    expect(localStorage.getItem(intentKey)).toBe(marker);
    expect(
      fetcher.mock.calls.filter(([input]) => path(input).endsWith("/me")),
    ).toHaveLength(meCalls);
    expect(posts(fetcher)[0][1]?.signal?.aborted).toBe(true);
  });

  it("counts Kazakh letters and non-BMP characters as Unicode code points at the 200 limit", async () => {
    const boundary = "Ә".repeat(199) + "𐐷";
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      if (path(input).endsWith("/me"))
        return json({ id: ids.a, businesses: [] });
      if (path(input).endsWith("/business-creation-result"))
        return json({ status: "not_observed", business: null });
      if (init?.method === "POST") return json(errorBody(422), 422);
      return defaultFetch(input, init);
    });
    renderQa({ fetcher });
    const submit = await fillBusiness(boundary + "а");
    expect(submit).toBeDisabled();
    fireEvent.click(submit);
    expect(posts(fetcher)).toHaveLength(0);
    fireEvent.change(
      screen.getByLabelText("Название магазина", { exact: true }),
      { target: { value: boundary } },
    );
    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    await waitFor(() => expect(posts(fetcher)).toHaveLength(1));
    expect(JSON.parse(String(posts(fetcher)[0][1]?.body))).toEqual({
      name: boundary,
      category: "other",
    });
  });
});

describe("customer edit — compare-and-set and ambiguous response safety", () => {
  it("sends the original snapshot and normalized changes, blocks duplicate clicks, then refetches", async () => {
    let stored = customer();
    const pending = deferred<Response>();
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      if (isPatch(init)) return pending.promise;
      if (path(input).endsWith("/customers"))
        return json({ items: [stored], next_cursor: null });
      return defaultFetch(input, init);
    });
    renderQa({ fetcher });
    const form = await openEditor();
    fireEvent.change(form.getByLabelText("Имя", { exact: true }), {
      target: { value: "  Әлия 𐐷  " },
    });
    fireEvent.change(form.getByLabelText("Заметка", { exact: true }), {
      target: { value: "  Исправлено  " },
    });
    const save = form.getByRole("button", {
      name: "Сохранить изменения",
      exact: true,
    });
    fireEvent.click(save);
    fireEvent.click(save);
    await waitFor(() =>
      expect(
        fetcher.mock.calls.filter(([, init]) => isPatch(init)),
      ).toHaveLength(1),
    );
    expect(save).toBeDisabled();
    const [url, init] = fetcher.mock.calls.find(([, options]) =>
      isPatch(options),
    )!;
    expect(path(url)).toBe(
      `/api/v1/businesses/${ids.shopA}/customers/${ids.customer}`,
    );
    expect(JSON.parse(String(init?.body))).toEqual({
      expected: {
        display_name: "QA Клиент A",
        note: "Вымышленный клиент QA",
        contact: null,
      },
      changes: { display_name: "Әлия 𐐷", note: "Исправлено", contact: null },
    });
    stored = { ...stored, display_name: "Әлия 𐐷", note: "Исправлено" };
    await act(async () => {
      pending.resolve(json(stored));
    });
    await screen.findByRole("heading", { name: "Әлия 𐐷", exact: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(posts(fetcher)).toHaveLength(0);
  });

  it("409 preserves user changes, blocks overwrite, and hides raw server text", async () => {
    const fetcher = vi.fn<typeof fetch>((input, init) =>
      isPatch(init)
        ? Promise.resolve(json(errorBody(409), 409))
        : defaultFetch(input, init),
    );
    renderQa({ fetcher });
    const form = await openEditor();
    fireEvent.change(form.getByLabelText("Имя", { exact: true }), {
      target: { value: "Не потерять ввод" },
    });
    fireEvent.click(
      form.getByRole("button", { name: "Сохранить изменения", exact: true }),
    );
    await waitFor(() =>
      expect(
        form.getByRole("button", { name: "Сохранить изменения", exact: true }),
      ).toBeDisabled(),
    );
    expect(form.getByLabelText("Имя", { exact: true })).toHaveValue(
      "Не потерять ввод",
    );
    fireEvent.click(
      form.getByRole("button", { name: "Сохранить изменения", exact: true }),
    );
    expect(fetcher.mock.calls.filter(([, init]) => isPatch(init))).toHaveLength(
      1,
    );
    expect(
      screen.queryByText("PRIVATE_SERVER_TRACE_MUST_NOT_RENDER"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "QA Клиент A", exact: true }),
    ).toBeVisible();
  });

  it("lost PATCH response freezes fields and retries only the same expected/changes body", async () => {
    let stored = customer();
    let patches = 0;
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      if (isPatch(init)) {
        patches++;
        stored = { ...stored, display_name: "Исправление после потери ответа" };
        if (patches === 1) throw new TypeError("Synthetic lost PATCH reply");
        return json(stored);
      }
      if (path(input).endsWith("/customers"))
        return json({ items: [stored], next_cursor: null });
      return defaultFetch(input, init);
    });
    renderQa({ fetcher });
    const form = await openEditor();
    fireEvent.change(form.getByLabelText("Имя", { exact: true }), {
      target: { value: "Исправление после потери ответа" },
    });
    fireEvent.click(
      form.getByRole("button", { name: "Сохранить изменения", exact: true }),
    );
    await waitFor(() =>
      expect(
        form.getByRole("button", { name: "Сохранить изменения", exact: true }),
      ).toBeEnabled(),
    );
    expect(form.getByLabelText("Имя", { exact: true })).toBeDisabled();
    expect(patches).toBe(1);
    fireEvent.click(
      form.getByRole("button", { name: "Сохранить изменения", exact: true }),
    );
    await screen.findByRole("heading", {
      name: "Исправление после потери ответа",
      exact: true,
    });
    const calls = fetcher.mock.calls.filter(([, init]) => isPatch(init));
    expect(calls).toHaveLength(2);
    expect(calls[1][1]?.body).toBe(calls[0][1]?.body);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("rejects a successful HTTP response for another business instead of reporting saved", async () => {
    const fetcher = vi.fn<typeof fetch>((input, init) =>
      isPatch(init)
        ? Promise.resolve(json(customer(ids.shopB, "FOREIGN_PRIVATE_NAME")))
        : defaultFetch(input, init),
    );
    renderQa({ fetcher });
    const form = await openEditor();
    fireEvent.change(form.getByLabelText("Имя", { exact: true }), {
      target: { value: "Моя правка" },
    });
    fireEvent.click(
      form.getByRole("button", { name: "Сохранить изменения", exact: true }),
    );
    await waitFor(() =>
      expect(
        form.getByRole("button", { name: "Сохранить изменения", exact: true }),
      ).toBeEnabled(),
    );
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(form.getByLabelText("Имя", { exact: true })).toHaveValue(
      "Моя правка",
    );
    expect(screen.queryByText("FOREIGN_PRIVATE_NAME")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "QA Клиент A", exact: true }),
    ).toBeVisible();
  });

  it("late edit response after an account switch cannot replace the newer owner's list", async () => {
    const pending = deferred<Response>();
    const fetcher = vi.fn<typeof fetch>((input, init) =>
      isPatch(init) ? pending.promise : defaultFetch(input, init),
    );
    const qa = renderQa({ fetcher });
    const form = await openEditor();
    fireEvent.change(form.getByLabelText("Имя", { exact: true }), {
      target: { value: "OLD_USER_LATE_RESULT" },
    });
    fireEvent.click(
      form.getByRole("button", { name: "Сохранить изменения", exact: true }),
    );
    await waitFor(() =>
      expect(
        fetcher.mock.calls.filter(([, init]) => isPatch(init)),
      ).toHaveLength(1),
    );
    await act(async () => {
      qa.mock.emit(session(ids.b));
    });
    await screen.findByRole("heading", { name: "QA Клиент B", exact: true });
    await act(async () => {
      pending.resolve(json(customer(ids.shopA, "OLD_USER_LATE_RESULT")));
    });
    expect(screen.queryByText("OLD_USER_LATE_RESULT")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "QA Клиент B", exact: true }),
    ).toBeVisible();
    expect(
      fetcher.mock.calls.find(([, init]) => isPatch(init))![1]?.signal?.aborted,
    ).toBe(true);
  });

  it("customer editor accepts 200 Unicode code points and rejects 201 without PATCH", async () => {
    const fetcher = vi.fn<typeof fetch>((input, init) =>
      isPatch(init)
        ? Promise.resolve(json(errorBody(422), 422))
        : defaultFetch(input, init),
    );
    renderQa({ fetcher });
    const form = await openEditor();
    const boundary = "Қ".repeat(199) + "𐐷";
    fireEvent.change(form.getByLabelText("Имя", { exact: true }), {
      target: { value: boundary + "а" },
    });
    const save = form.getByRole("button", {
      name: "Сохранить изменения",
      exact: true,
    });
    expect(save).toBeDisabled();
    fireEvent.click(save);
    expect(fetcher.mock.calls.filter(([, init]) => isPatch(init))).toHaveLength(
      0,
    );
    fireEvent.change(form.getByLabelText("Имя", { exact: true }), {
      target: { value: boundary },
    });
    expect(save).toBeEnabled();
    fireEvent.click(save);
    await waitFor(() =>
      expect(
        fetcher.mock.calls.filter(([, init]) => isPatch(init)),
      ).toHaveLength(1),
    );
    expect(
      JSON.parse(
        String(fetcher.mock.calls.find(([, init]) => isPatch(init))![1]?.body),
      ).changes.display_name,
    ).toBe(boundary);
    await waitFor(() =>
      expect(form.getByLabelText("Имя", { exact: true })).toBeEnabled(),
    );
  });
});
