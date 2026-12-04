/** "Что сделать сегодня": rule items are shown without AI; wording is optional. */
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultFetch, json, renderQa } from "./qa-fixtures";

afterEach(() => vi.unstubAllGlobals());

const item = (reason: string) => ({
  id: "old_debt:c1",
  kind: "old_debt",
  title: "Старый долг: Айгуль",
  reason,
  button: "open_debt",
  button_label: "Открыть долг",
  link: "/seller/debts?customer_id=c1",
});
const rule = "Айгуль должен 5 000 ₸, последняя операция была 20 дн. назад.";

function setup(polished: boolean) {
  const calls: string[] = [];
  const fetcher = vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/today/polish")) {
      calls.push("polish");
      return json({
        items: [item("Айгуль должен 5 000 ₸ уже 20 дн. — напомните ей.")],
        ai: polished,
        model: polished ? "m" : null,
      });
    }
    if (url.pathname.endsWith("/today")) {
      calls.push("today");
      return json({ items: [item(rule)], ai: false, model: null });
    }
    return defaultFetch(input, init);
  });
  renderQa({ route: "/seller", fetcher });
  return calls;
}

describe("Список «Что сделать сегодня»", () => {
  it("shows the rule text with one button and works without AI", async () => {
    const calls = setup(false);
    expect(await screen.findByText(rule)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Открыть долг" })).toHaveAttribute(
      "href",
      "/seller/debts?customer_id=c1",
    );
    expect(calls).toEqual(["today"]);
    await userEvent.click(
      screen.getByRole("button", { name: /Улучшить текст AI/ }),
    );
    expect(await screen.findByText(rule)).toBeInTheDocument();
    expect(calls).toEqual(["today", "polish"]);
  });

  it("swaps in the reworded text only when the server says AI wrote it", async () => {
    setup(true);
    await screen.findByText(rule);
    await userEvent.click(
      screen.getByRole("button", { name: /Улучшить текст AI/ }),
    );
    expect(await screen.findByText(/напомните ей/)).toBeInTheDocument();
    expect(screen.getByText(/Текст переписал AI/)).toBeInTheDocument();
  });
});
