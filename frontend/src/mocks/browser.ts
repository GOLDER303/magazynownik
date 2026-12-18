import { setupWorker } from "msw/browser";
import { db } from "./db";
import { applyDemoSeed } from "./demoSeed";
import type { ApiMockMode } from "./mockMode";
import { allHandlers, missingHandlers } from "./handlers";

// Starts the MSW worker with handlers for the given mode; the all mode also loads the Polish demo data.
export async function startMockWorker(mockMode: Exclude<ApiMockMode, "none">): Promise<void> {
  if (mockMode === "all") applyDemoSeed(db, new Date());
  const worker = setupWorker(...(mockMode === "all" ? allHandlers : missingHandlers));
  await worker.start({ onUnhandledRequest: "bypass" });
}
