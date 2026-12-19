import { db, type MockSection } from "../db";
import { getSectionPlacement, validateSectionNesting } from "../sectionRules";
import { createBadRequest, createCrudHandlers, readBoolean, readRequiredString } from "./crud";
import { createErrorResponse } from "./http";

// Section as returned by the API, with its type and computed depth and path.
function toSectionResponse(section: MockSection) {
  const sectionType = db.sectionTypes.find((storedType) => storedType.id === section.sectionTypeId);
  return {
    id: section.id,
    parentId: section.parentId,
    name: section.name,
    sectionTypeId: section.sectionTypeId,
    sectionTypeCode: sectionType?.code ?? null,
    sectionTypeName: sectionType?.name ?? null,
    isActive: section.isActive,
    ...getSectionPlacement(db.sections, section.id),
  };
}

export const sectionHandlers = createCrudHandlers<MockSection>({
  path: "/sections",
  readRoles: ["warehouseman"],
  writeRoles: ["warehouseman"],
  getRecords: () => db.sections,
  toResponse: toSectionResponse,
  notFoundMessage: "Section not found",
  buildRecord: (fields, recordId) => {
    const name = readRequiredString(fields, "name", 100);
    if (name instanceof Response) return name;
    const isActive = readBoolean(fields, "isActive", true);
    if (isActive instanceof Response) return isActive;
    if (typeof fields.sectionTypeId !== "number") return createBadRequest("sectionTypeId must not be null");
    const sectionTypeId = fields.sectionTypeId;
    if (!db.sectionTypes.some((sectionType) => sectionType.id === sectionTypeId)) {
      return createErrorResponse(404, "Not Found", "Section type not found");
    }
    const parentId = typeof fields.parentId === "number" ? fields.parentId : null;
    if (parentId !== null && !db.sections.some((section) => section.id === parentId)) {
      return createErrorResponse(404, "Not Found", "Parent section not found");
    }
    const storedSection = db.sections.find((section) => section.id === recordId);
    const nestingMessage = validateSectionNesting(db, {
      id: recordId,
      parentId,
      sectionTypeId,
      previousParentId: storedSection?.parentId,
    });
    if (nestingMessage) return createBadRequest(nestingMessage);
    return { parentId, name, sectionTypeId, isActive };
  },
  getDeleteConflict: (section) =>
    db.sections.some((storedSection) => storedSection.parentId === section.id) ||
    db.items.some((item) => item.sectionId === section.id)
      ? "Sekcja zawiera podsekcje lub przedmioty"
      : undefined,
});
