import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import "../index.css";
import { AppProviders } from "./providers";
import { createQueryClient } from "./queryClient";
import { AppRoutes } from "./router";

// Starts MSW unless VITE_API_MOCK is none.
async function enableMocking(): Promise<void> {
  const mockMode = import.meta.env.VITE_API_MOCK ?? "missing";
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
