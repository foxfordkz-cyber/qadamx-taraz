/** Photo of a receipt or notebook → editable sale text. Nothing is written to the ledger. */
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultFetch, ids, json, renderQa } from "./qa-fixtures";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const jpeg = () =>
  new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "check.jpg", {
    type: "image/jpeg",
  });

function setup(reply: () => Response) {
  const posts: { path: string; body: unknown }[] = [];
  const fetcher = vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/lab/photo-text")) {
      posts.push({ path: url.pathname, body: init?.body });
      return reply();
    }
    return defaultFetch(input, init);
  });
  renderQa({ route: `/seller/sale?business_id=${ids.shopA}`, fetcher });
  return { posts };
}

const pick = async (file: File) => {
  const button = await screen.findByRole("button", {
    name: "Фото чека или тетради",
  });
  const input =
    button.parentElement!.querySelector<HTMLInputElement>(
      'input[type="file"]',
    )!;
  // The picker filters by `accept`; skip that to check the component's own guard.
  await userEvent.setup({ applyAccept: false }).upload(input, file);
};

describe("Фото чека → текст продажи", () => {
  it("puts the recognised text into the sale field without saving anything", async () => {
    const { posts } = setup(() =>
      json({
        text: "Айгуль взяла муку за 4200, заплатила 2200",
        kind: "receipt",
        source: "gemini",
        external_requests: 1,
      }),
    );
    await pick(jpeg());
    expect(
      await screen.findByText(/Текст с фото вставлен/),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Текст для AI" })).toHaveValue(
      "Айгуль взяла муку за 4200, заплатила 2200",
    );
    expect(posts).toHaveLength(1);
    expect(posts[0].path).toBe(
      `/api/v1/businesses/${ids.shopA}/lab/photo-text`,
    );
    expect(posts[0].body).toBeInstanceOf(FormData);
    expect((posts[0].body as FormData).get("photo")).toBeInstanceOf(Blob);
  });

  it("rejects other file types before any upload", async () => {
    const { posts } = setup(() => json({}));
    await pick(new File(["x"], "note.pdf", { type: "application/pdf" }));
    expect(
      await screen.findByText("Нужен снимок JPEG, PNG или WebP."),
    ).toBeInTheDocument();
    expect(posts).toEqual([]);
  });

  it("asks for manual input when the AI limit is reached", async () => {
    setup(() =>
      json(
        {
          error: { code: "LAB_LIMIT", message: "limit", fields: {} },
          request_id: ids.request,
        },
        429,
      ),
    );
    await pick(jpeg());
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Лимит AI на сегодня исчерпан",
      ),
    );
    expect(screen.getByRole("textbox", { name: "Текст для AI" })).toHaveValue(
      "",
    );
  });
});
