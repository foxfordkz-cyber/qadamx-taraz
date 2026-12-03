import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "../shared/i18n";
import { CreateBusinessForm } from "../app/onboarding";
import * as runtime from "../app/runtime";
import type { SellerGateway } from "../shared/api/gateway";

function setup(createBusiness: SellerGateway["createBusiness"]) {
  vi.spyOn(runtime, "useRuntime").mockReturnValue({
    gateway: { createBusiness } as SellerGateway,
  } as ReturnType<typeof runtime.useRuntime>);
  const onCreated = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider>
        <CreateBusinessForm
          onCreated={onCreated}
          onRefresh={() => undefined}
          refreshing={false}
        />
      </I18nProvider>
    </QueryClientProvider>,
  );
  return onCreated;
}

describe("self-service business creation", () => {
  it("keeps the action disabled until the name is valid, then submits name and category only", async () => {
    const create = vi.fn(async () => undefined);
    const onCreated = setup(create);
    const submit = screen.getByRole("button", { name: "Создать точку" });
    expect(submit).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Название точки"), "  Асқар  ");
    await userEvent.selectOptions(
      screen.getByLabelText("Категория"),
      "clothes",
    );
    await userEvent.click(submit);
    await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
    expect(create).toHaveBeenCalledWith({
      name: "  Асқар  ",
      category: "clothes",
    });
  });
  it("shows an error and keeps the entered name when creation fails", async () => {
    const create = vi.fn(async () => {
      throw new Error("down");
    });
    const onCreated = setup(create);
    await userEvent.type(screen.getByLabelText("Название точки"), "Дүкен");
    await userEvent.click(
      screen.getByRole("button", { name: "Создать точку" }),
    );
    await screen.findByText(/Не удалось создать точку/);
    expect(onCreated).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Название точки")).toHaveValue("Дүкен");
  });
});
