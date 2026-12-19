import { TabbedPage, type PageTab } from "../shared/TabbedPage";
import { AddressesTab } from "./AddressesTab";
import { CitiesTab } from "./CitiesTab";
import { CountriesTab } from "./CountriesTab";

const ADDRESS_TABS: PageTab[] = [
  { key: "countries", label: "Kraje", render: () => <CountriesTab /> },
  { key: "cities", label: "Miasta", render: () => <CitiesTab /> },
  { key: "addresses", label: "Adresy", render: () => <AddressesTab /> },
];

// Country, city and address dictionaries in tabs kept in the URL.
export function AddressesPage() {
  return (
    <TabbedPage
      title="Adresy"
      description="Słowniki krajów, miast i adresów używanych w kontach użytkowników."
      tabsLabel="Słowniki adresów"
      tabs={ADDRESS_TABS}
    />
  );
}
