import { PageHeader } from "../ui/PageHeader";

// Stand-in page for a view that is not built yet.
export function PlaceholderPage({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="rounded-xl border border-line bg-white p-8 text-sm text-muted">
        Ten widok zostanie dodany w kolejnych etapach.
      </div>
    </>
  );
}
