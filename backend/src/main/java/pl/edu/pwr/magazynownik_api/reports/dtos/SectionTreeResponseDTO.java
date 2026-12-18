package pl.edu.pwr.magazynownik_api.reports.dtos;

public record SectionTreeResponseDTO(
        Integer sectionId,
        Integer parentSectionId,
        String sectionName,
        String sectionTypeCode,
        String sectionTypeName,
        Boolean isActive,
        Integer depth,
        String path
) {
}