import type { MockSection, MockSectionType, MockSectionTypeParent } from "./db";

type SectionRulesStore = {
  sections: MockSection[];
  sectionTypes: MockSectionType[];
  sectionTypeParents: MockSectionTypeParent[];
};

type SectionCandidate = {
  id?: number;
  parentId: number | null;
  sectionTypeId: number;
  previousParentId?: number | null;
};

// Mirrors trg_validate_section_nesting and returns its Polish message, or undefined when the section is valid.
export function validateSectionNesting(store: SectionRulesStore, candidate: SectionCandidate): string | undefined {
  const childType = store.sectionTypes.find((sectionType) => sectionType.id === candidate.sectionTypeId);
  if (candidate.parentId === null) {
    return childType?.canBeRoot ? undefined : "Ten typ sekcji nie może być sekcją główną";
  }

  const parentSection = store.sections.find((section) => section.id === candidate.parentId);
  const parentType = store.sectionTypes.find((sectionType) => sectionType.id === parentSection?.sectionTypeId);
  const isNestingAllowed = store.sectionTypeParents.some(
    (typeParent) => typeParent.childTypeId === candidate.sectionTypeId && typeParent.parentTypeId === parentType?.id,
  );
  if (!isNestingAllowed) {
    return `Sekcja typu ${childType?.name} nie może znajdować się w sekcji typu ${parentType?.name}`;
  }

  const { id: sectionId } = candidate;
  const isMovedToNewParent = sectionId !== undefined && candidate.parentId !== candidate.previousParentId;
  if (isMovedToNewParent && hasAncestor(store.sections, candidate.parentId, sectionId)) {
    return "Przeniesienie utworzyłoby cykl w drzewie sekcji";
  }
  return undefined;
}

// Whether the section is the start section or one of its ancestors.
function hasAncestor(sections: MockSection[], startSectionId: number, ancestorId: number): boolean {
  const visitedIds = new Set<number>();
  let nextId: number | null = startSectionId;
  while (nextId !== null && !visitedIds.has(nextId)) {
    if (nextId === ancestorId) return true;
    visitedIds.add(nextId);
    nextId = sections.find((section) => section.id === nextId)?.parentId ?? null;
  }
  return false;
}

// Depth from the root and the path joined with " > " like fn_get_section_path.
export function getSectionPlacement(sections: MockSection[], sectionId: number): { depth: number; path: string } {
  const pathNames: string[] = [];
  const visitedIds = new Set<number>();
  let nextId: number | null = sectionId;
  while (nextId !== null && !visitedIds.has(nextId)) {
    visitedIds.add(nextId);
    const section = sections.find((storedSection) => storedSection.id === nextId);
    if (!section) break;
    pathNames.unshift(section.name);
    nextId = section.parentId;
  }
  return { depth: pathNames.length - 1, path: pathNames.join(" > ") };
}
