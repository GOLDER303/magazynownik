package pl.edu.pwr.magazynownik_api.sections.dtos;

public record SectionTreeResponseDTO(
        Integer id,
        Integer parentSectionId,
        String sectionName,
        Integer sectionTypeId,
        String sectionTypeCode,
        String sectionTypeName,
        String path
) {
}