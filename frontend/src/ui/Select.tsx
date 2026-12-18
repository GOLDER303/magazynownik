import { useId, type ReactNode, type SelectHTMLAttributes } from "react";
import { REQUIRED_LABEL_CLASS } from "./fieldStyles";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  error?: string;
  isLabelHidden?: boolean;
  isRequired?: boolean;
  children: ReactNode;
};

export function Select({ label, error, isLabelHidden = false, isRequired = false, id, className = "", children, ...selectProps }: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={selectId} className={isLabelHidden ? "sr-only" : `text-xs font-semibold text-ink-soft ${isRequired ? REQUIRED_LABEL_CLASS : ""}`}>
        {label}
      </label>
      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`h-11 rounded-lg border bg-white px-3 text-sm text-ink outline-none focus:border-accent disabled:bg-page disabled:text-subtle ${error ? "border-danger" : "border-field-line"}`}
        {...selectProps}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
