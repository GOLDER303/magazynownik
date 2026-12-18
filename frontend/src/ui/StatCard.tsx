type StatCardProps = {
  label: string;
  value: number | string;
  hint?: string;
  isHighlighted?: boolean;
};

// Card with one headline number.
export function StatCard({ label, value, hint, isHighlighted = false }: StatCardProps) {
  return (
    <section aria-label={label} className="rounded-xl border border-line bg-white px-5 py-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-2 text-3xl font-semibold tracking-tight ${isHighlighted ? "text-accent" : "text-ink"}`}>{value}</p>
      {hint && <p className="mt-2 text-xs text-subtle">{hint}</p>}
    </section>
  );
}
