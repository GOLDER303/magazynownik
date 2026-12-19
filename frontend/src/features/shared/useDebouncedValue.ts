import { useEffect, useState } from "react";

// Value that follows the input only after it stays unchanged for the delay.
export function useDebouncedValue<TValue>(inputValue: TValue, delayMs: number): TValue {
  const [debouncedValue, setDebouncedValue] = useState(inputValue);
  useEffect(() => {
    const timerId = setTimeout(() => setDebouncedValue(inputValue), delayMs);
    return () => clearTimeout(timerId);
  }, [inputValue, delayMs]);
  return debouncedValue;
}
