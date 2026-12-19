import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import "../index.css";
import { resolveMockMode } from "../mocks/mockMode";
import { AppProviders } from "./providers";
import { createQueryClient } from "./queryClient";
import { AppRoutes } from "./router";

// Starts MSW unless the resolved mock mode is none.
async function enableMocking(): Promise<void> {
  const mockMode = resolveMockMode(import.meta.env.VITE_API_MOCK, import.meta.env.DEV);
  if (mockMode === "none") return;
  const { startMockWorker } = await import("../mocks/browser");
  await startMockWorker(mockMode);
}

const queryClient = createQueryClient();

enableMocking().then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <BrowserRouter>
        <AppProviders queryClient={queryClient}>
          <AppRoutes />
        </AppProviders>
      </BrowserRouter>
    </StrictMode>,
  );
});
