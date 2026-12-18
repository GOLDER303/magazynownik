import type { ReactNode } from "react";
import { useSearchParams } from "react-router";
import { PageHeader } from "../../ui/PageHeader";

export type PageTab = {
  key: string;
  label: string;
  render: () => ReactNode;
};

type TabbedPageProps = {
  title: string;
  description: string;
  tabsLabel: string;
  tabs: readonly PageTab[];
};

// Page header with tabs whose selection is kept in the URL.
export function TabbedPage({ title, description, tabsLabel, tabs }: TabbedPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = tabs.find((tab) => tab.key === searchParams.get("tab")) ?? tabs[0];

  return (
    <>
      <PageHeader title={title} description={description} />
      <div role="tablist" aria-label={tabsLabel} className="mb-5 flex gap-1 border-b border-line">
        {tabs.map((tab) => {
          const isSelected = tab.key === activeTab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSearchParams({ tab: tab.key })}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                isSelected ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" aria-label={activeTab.label}>
        {activeTab.render()}
      </div>
    </>
  );
}
