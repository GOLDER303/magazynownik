import { useSearchParams } from "react-router";
import { PageHeader } from "../../ui/PageHeader";
import { AddressesTab } from "./AddressesTab";
import { CitiesTab } from "./CitiesTab";
import { CountriesTab } from "./CountriesTab";

const ADDRESS_TABS = [
  { key: "countries", label: "Kraje", render: () => <CountriesTab /> },
  { key: "cities", label: "Miasta", render: () => <CitiesTab /> },
  { key: "addresses", label: "Adresy", render: () => <AddressesTab /> },
] as const;

// Country, city and address dictionaries in tabs kept in the URL.
export function AddressesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = ADDRESS_TABS.find((tab) => tab.key === searchParams.get("tab")) ?? ADDRESS_TABS[0];

  return (
    <>
      <PageHeader title="Adresy" description="Słowniki krajów, miast i adresów używanych w kontach użytkowników." />
      <div role="tablist" aria-label="Słowniki adresów" className="mb-5 flex gap-1 border-b border-line">
        {ADDRESS_TABS.map((tab) => {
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
