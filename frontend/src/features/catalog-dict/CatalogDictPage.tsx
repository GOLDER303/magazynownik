import { TabbedPage, type PageTab } from "../shared/TabbedPage";
import { CategoriesTab } from "./CategoriesTab";
import { ModelsTab } from "./ModelsTab";
import { UnitsTab } from "./UnitsTab";

const CATALOG_DICT_TABS: PageTab[] = [
  { key: "models", label: "Modele", render: () => <ModelsTab /> },
  { key: "categories", label: "Kategorie", render: () => <CategoriesTab /> },
  { key: "units", label: "Jednostki", render: () => <UnitsTab /> },
];

// Item model, category and unit dictionaries in tabs kept in the URL.
export function CatalogDictPage() {
  return (
    <TabbedPage
      title="Modele i kategorie"
      description="Słowniki modeli przedmiotów, kategorii i jednostek miary."
      tabsLabel="Słowniki katalogu"
      tabs={CATALOG_DICT_TABS}
    />
  );
}
