import { X, type LucideIcon } from "lucide-react";
import { useId, type ReactNode } from "react";

type SidePanelProps = {
  title: string;
  icon?: LucideIcon;
  onClose: () => void;
  children: ReactNode;
};

// Right-hand card holding a form next to a table.
export function SidePanel({ title, icon: Icon, onClose, children }: SidePanelProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="self-start rounded-xl border border-line bg-white">
      <header className="flex items-center gap-2.5 border-b border-line px-5 py-4">
        {Icon && <Icon aria-hidden="true" className="size-4 text-ink-soft" />}
        <h2 id={titleId} className="flex-1 text-base font-semibold text-ink">
          {title}
        </h2>
        <button type="button" onClick={onClose} aria-label="Zamknij panel" className="rounded p-1 text-muted hover:bg-page hover:text-ink">
          <X aria-hidden="true" className="size-4" />
        </button>
      </header>
      <div className="px-5 py-5">{children}</div>
    </section>
  );
}
