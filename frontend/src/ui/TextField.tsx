import { useId, type InputHTMLAttributes } from "react";
import { REQUIRED_LABEL_CLASS } from "./fieldStyles";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  isRequired?: boolean;
};

export function TextField({ label, error, hint, isRequired = false, id, className = "", ...inputProps }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const describedById = error ? errorId : hint ? hintId : undefined;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={inputId} className={`text-xs font-semibold text-ink-soft ${isRequired ? REQUIRED_LABEL_CLASS : ""}`}>
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedById}
        className={`h-11 rounded-lg border bg-white px-3 text-sm text-ink outline-none focus:border-accent ${error ? "border-danger" : "border-field-line"}`}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={hintId} className="text-xs text-subtle">
          {hint}
        </p>
      )}
    </div>
  );
}
