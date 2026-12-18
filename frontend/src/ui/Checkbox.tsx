import type { InputHTMLAttributes } from "react";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string;
};

export function Checkbox({ label, className = "", ...inputProps }: CheckboxProps) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2 text-xs text-[#5b6775] ${className}`}>
      <input type="checkbox" className="size-4 rounded accent-accent" {...inputProps} />
      {label}
    </label>
  );
}
