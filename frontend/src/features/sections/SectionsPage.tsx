import { TabbedPage, type PageTab } from "../shared/TabbedPage";
import { SectionTypesTab } from "./SectionTypesTab";
import { SectionsTab } from "./SectionsTab";

const SECTION_TABS: PageTab[] = [
  { key: "sections", label: "Sekcje", render: () => <SectionsTab /> },
  { key: "types", label: "Typy sekcji", render: () => <SectionTypesTab /> },
];

// Section tree and section type dictionary in tabs kept in the URL.
export function SectionsPage() {
  return (
    <TabbedPage
      title="Lokalizacje (sekcje)"
      description="Drzewo sekcji magazynu i słownik typów sekcji."
      tabsLabel="Lokalizacje"
      tabs={SECTION_TABS}
    />
  );
}
