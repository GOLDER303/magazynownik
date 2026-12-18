import { setupWorker } from "msw/browser";
import { allHandlers, missingHandlers } from "./handlers";

export type ApiMockMode = "missing" | "all" | "none";

// Starts the MSW worker with handlers for the given mode.
export async function startMockWorker(mockMode: Exclude<ApiMockMode, "none">): Promise<void> {
  const worker = setupWorker(...(mockMode === "all" ? allHandlers : missingHandlers));
  await worker.start({ onUnhandledRequest: "bypass" });
}
