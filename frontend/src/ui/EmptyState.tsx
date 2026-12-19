type EmptyStateProps = {
  title: string;
  description?: string;
};

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description && <p className="text-sm text-muted">{description}</p>}
    </div>
  );
}
