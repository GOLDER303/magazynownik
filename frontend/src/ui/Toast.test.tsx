import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useToast } from "./toastContext";
import { ToastProvider } from "./ToastProvider";

function ToastTrigger() {
  const { showToast } = useToast();
  return (
    <button type="button" onClick={() => showToast("Zapisano zmiany")}>
      Zapisz
    </button>
  );
}

describe("Toast", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows a message and hides it after a few seconds", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Zapisz" }));
    expect(screen.getByRole("status")).toHaveTextContent("Zapisano zmiany");

    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByText("Zapisano zmiany")).not.toBeInTheDocument();
  });

  it("closes on the close button", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Zapisz" }));
    await user.click(screen.getByRole("button", { name: "Zamknij powiadomienie" }));

    expect(screen.queryByText("Zapisano zmiany")).not.toBeInTheDocument();
  });
});
