import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { I18nProvider } from "../shared/i18n";
import { ApiError } from "../shared/api/client";

const state = vi.hoisted(() => ({
  request: vi.fn(),
  scope: "owner-a",
  business: { id: "shop-a" },
  status: { data: { remaining: 3, advice: true }, refetch: vi.fn() },
}));
vi.mock("../app/runtime", () => ({
  useRuntime: () => ({ api: { request: state.request }, scope: state.scope }),
  useBusiness: () => ({ business: state.business }),
}));
vi.mock("../shared/localAI", async (original) => ({
  ...(await original<typeof import("../shared/localAI")>()),
  useLocalAIStatus: () => state.status,
}));
import { LocalAdvice } from "../features/assistant/LocalAdvice";
const form = () => (
  <I18nProvider>
    <LocalAdvice />
  </I18nProvider>
);
afterEach(() => {
  vi.clearAllMocks();
  state.business.id = "shop-a";
  state.status.data.remaining = 3;
});

it("explains an exhausted allowance and never sends a request", async () => {
  state.status.data.remaining = 0;
  render(form());
  await userEvent.type(
    screen.getByLabelText("Вопрос о бизнесе"),
    "Как улучшить продажи?",
  );
  expect(screen.getByRole("button", { name: "Получить совет" })).toBeDisabled();
  expect(screen.getByRole("alert")).toHaveTextContent(
    "лимит Gemini закончился",
  );
  expect(state.request).not.toHaveBeenCalled();
});

it("shows a labelled model answer only after explicit submit", async () => {
  state.request.mockResolvedValue({
    answer: "Ответ тестового провайдера",
    source: "ai_advice",
    uses_shop_facts: false,
  });
  render(form());
  await userEvent.type(
    screen.getByLabelText("Вопрос о бизнесе"),
    "Как выбрать ассортимент?",
  );
  expect(state.request).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Получить совет" }));
  expect(await screen.findByText("Ответ тестового провайдера")).toBeVisible();
  expect(state.request).toHaveBeenCalledTimes(1);
  expect(state.request.mock.calls[0][0]).toBe(
    "/businesses/shop-a/local-ai/advice",
  );
  expect(JSON.parse(state.request.mock.calls[0][1].body)).toEqual({
    question: "Как выбрать ассортимент?",
    locale: "ru",
  });
});

it("does not display a late previous shop answer", async () => {
  let resolve!: (value: unknown) => void;
  state.request.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const view = render(form());
  await userEvent.type(screen.getByLabelText("Вопрос о бизнесе"), "Вопрос");
  await userEvent.click(screen.getByRole("button", { name: "Получить совет" }));
  const signal = state.request.mock.calls[0][1].signal;
  state.business.id = "shop-b";
  view.rerender(form());
  expect(signal.aborted).toBe(true);
  resolve({ answer: "Old shop answer", source: "ai_advice" });
  await waitFor(() =>
    expect(screen.getByLabelText("Вопрос о бизнесе")).toHaveValue(""),
  );
  expect(screen.queryByText("Old shop answer")).not.toBeInTheDocument();
});

it("keeps the question on provider failure without retry or fake answer", async () => {
  state.request.mockRejectedValue(new ApiError(503, "AI_UNAVAILABLE"));
  render(form());
  await userEvent.type(screen.getByLabelText("Вопрос о бизнесе"), "Вопрос");
  await userEvent.click(screen.getByRole("button", { name: "Получить совет" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("AI не ответил");
  expect(screen.getByLabelText("Вопрос о бизнесе")).toHaveValue("Вопрос");
  expect(state.request).toHaveBeenCalledTimes(1);
});
