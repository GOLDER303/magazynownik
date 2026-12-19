import { Search } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { REQUIRED_LABEL_CLASS } from "./fieldStyles";

export type ComboboxOption = {
  key: number;
  content: ReactNode;
};

type ComboboxProps = {
  label: string;
  isLabelHidden?: boolean;
  isRequired?: boolean;
  inputValue: string;
  onInputChange: (inputValue: string) => void;
  options: ComboboxOption[];
  onSelect: (optionKey: number) => void;
  placeholder?: string;
  emptyText?: string;
  isListShownWhenEmpty?: boolean;
  className?: string;
};

// Text input that filters a list of options picked by click, arrows or Enter.
export function Combobox({
  label,
  isLabelHidden = false,
  isRequired = false,
  inputValue,
  onInputChange,
  options,
  onSelect,
  placeholder,
  emptyText = "Brak wyników",
  isListShownWhenEmpty = false,
  className = "",
}: ComboboxProps) {
  const inputId = useId();
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const isListShown = isOpen && (isListShownWhenEmpty || inputValue.trim() !== "");
  const highlightedIndex = Math.min(activeIndex, options.length - 1);

  // Picks one option and closes the list.
  function selectOption(optionKey: number) {
    onSelect(optionKey);
    setIsOpen(false);
    setActiveIndex(0);
  }

  return (
    <div className={`relative flex flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={inputId}
        className={isLabelHidden ? "sr-only" : `text-xs font-semibold text-ink-soft ${isRequired ? REQUIRED_LABEL_CLASS : ""}`}
      >
        {label}
      </label>
      <div className="relative">
        <Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
        <input
          id={inputId}
          role="combobox"
          aria-expanded={isListShown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={isListShown && highlightedIndex >= 0 ? `${listId}-${highlightedIndex}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={inputValue}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setIsOpen(false)}
          onChange={(event) => {
            onInputChange(event.target.value);
            setIsOpen(true);
            setActiveIndex(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setIsOpen(true);
              setActiveIndex(Math.min(highlightedIndex + 1, options.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIndex(Math.max(highlightedIndex - 1, 0));
            } else if (event.key === "Enter" && isListShown && options[highlightedIndex]) {
              event.preventDefault();
              selectOption(options[highlightedIndex].key);
            } else if (event.key === "Escape") {
              setIsOpen(false);
            }
          }}
          className="h-11 w-full rounded-lg border border-field-line bg-white pr-3 pl-9 text-sm text-ink outline-none focus:border-accent"
        />
      </div>
      {isListShown && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute top-full right-0 left-0 z-20 mt-1 max-h-72 overflow-y-auto rounded-lg border border-line bg-white py-1 shadow-lg"
        >
          {options.length === 0 && <li className="px-3 py-2 text-sm text-muted">{emptyText}</li>}
          {options.map((option, optionIndex) => (
            <li
              key={option.key}
              id={`${listId}-${optionIndex}`}
              role="option"
              aria-selected={optionIndex === highlightedIndex}
              // Keeps focus in the input so blur does not close the list before the click.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => selectOption(option.key)}
              onMouseEnter={() => setActiveIndex(optionIndex)}
              className={`cursor-pointer px-3 py-2 text-sm text-ink ${optionIndex === highlightedIndex ? "bg-page" : ""}`}
            >
              {option.content}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
