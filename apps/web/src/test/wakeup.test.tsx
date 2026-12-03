import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { I18nProvider } from "../shared/i18n";
import {
  WAKE_DELAY_MS,
  trackBackendRequest,
  useServerWaking,
} from "../shared/api/wakeup";

function Probe() {
  return <p>{useServerWaking() ? "waking" : "awake"}</p>;
}
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("server waking state", () => {
  it("appears only for slow requests and clears when they finish", async () => {
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    let finish!: () => void;
    const slow = trackBackendRequest(
      new Promise<void>((resolve) => (finish = resolve)),
    );
    await act(
      async () => void (await vi.advanceTimersByTimeAsync(WAKE_DELAY_MS - 10)),
    );
    expect(screen.getByText("awake")).toBeInTheDocument();
    await act(async () => void (await vi.advanceTimersByTimeAsync(20)));
    expect(screen.getByText("waking")).toBeInTheDocument();
    await act(async () => {
      finish();
      await slow;
    });
    expect(screen.getByText("awake")).toBeInTheDocument();
  });
  it("never shows for fast requests, including failures", async () => {
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    await expect(
      trackBackendRequest(Promise.reject(new Error("x"))),
    ).rejects.toThrow();
    await act(
      async () => void (await vi.advanceTimersByTimeAsync(WAKE_DELAY_MS * 2)),
    );
    expect(screen.getByText("awake")).toBeInTheDocument();
  });
});
