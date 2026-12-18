import { createContext, useContext } from "react";

export type ToastTone = "success" | "danger";

export type ToastContextValue = {
  showToast: (message: string, tone?: ToastTone) => void;
};

export const ToastContext = createContext<ToastContextValue | null>(null);

// Reads the toast API provided by ToastProvider.
export function useToast(): ToastContextValue {
  const toastContextValue = useContext(ToastContext);
  if (!toastContextValue) throw new Error("useToast must be used inside ToastProvider");
  return toastContextValue;
}
