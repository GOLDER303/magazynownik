import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ToastContext, type ToastContextValue, type ToastTone } from "./toastContext";

type ToastMessage = {
  id: number;
  message: string;
  tone: ToastTone;
};

const TOAST_LIFETIME_MS = 4000;

// Shows short notices in the bottom right corner and hides them after a few seconds.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toastMessages, setToastMessages] = useState<ToastMessage[]>([]);
  const nextToastId = useRef(1);
  const dismissTimers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pendingTimers = dismissTimers.current;
    return () => pendingTimers.forEach((dismissTimer) => clearTimeout(dismissTimer));
  }, []);

  const hideToast = useCallback((toastId: number) => {
    setToastMessages((previousToasts) => previousToasts.filter((toast) => toast.id !== toastId));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = "success") => {
      const toastId = nextToastId.current++;
      setToastMessages((previousToasts) => [...previousToasts, { id: toastId, message, tone }]);
      const dismissTimer = setTimeout(() => {
        dismissTimers.current.delete(dismissTimer);
        hideToast(toastId);
      }, TOAST_LIFETIME_MS);
      dismissTimers.current.add(dismissTimer);
    },
    [hideToast],
  );

  const toastContextValue = useMemo<ToastContextValue>(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={toastContextValue}>
      {children}
      <div role="status" aria-live="polite" className="fixed right-6 bottom-6 z-50 flex flex-col gap-2">
        {toastMessages.map((toast) => {
          const ToneIcon = toast.tone === "success" ? CheckCircle2 : CircleAlert;
          return (
            <div
              key={toast.id}
              className="flex min-w-[280px] items-center gap-3 rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-lg"
            >
              <ToneIcon aria-hidden="true" className={`size-4 ${toast.tone === "success" ? "text-[#5fd08a]" : "text-[#ff8a80]"}`} />
              <span className="flex-1">{toast.message}</span>
              <button
                type="button"
                aria-label="Zamknij powiadomienie"
                onClick={() => hideToast(toast.id)}
                className="rounded p-0.5 text-white/70 hover:text-white"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
